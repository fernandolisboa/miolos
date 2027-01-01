import {
  completionRequestSchema,
  completionResponseSchema,
} from "@miolos/core";

import { platform, type HttpResponse } from "../platform";
import {
  confirmSession,
  ensureSession,
  remintSession,
} from "../session/bootstrap";
import {
  ELAPSED_CAP_MS,
  listPendingRecords,
  writePlayRecord,
  type PlayRecord,
} from "./play-record";

import { apiBaseUrl, postJson } from "../api/client";

const TERMINAL_STATUSES = new Set([400, 403, 404, 415, 422]);

const CAPPED_STATUS = 429;

const RETRY_DELAYS_MS = [2_000, 5_000, 15_000, 60_000] as const;

let flushing = false;
let inFlight = Promise.resolve();
let retryStep = 0;

// A retry is armed only while some live owner still wants one. A teardown bumps
// the era, so a flush that began before it is stale; a direct
// flushPendingCompletions caller has no owner but its own era, which never moves.
let era = 0;
let flushEra = 0;
let consumers = 0;

function retryIsOwned(startedIn: number): boolean {
  return era === startedIn || consumers > 0;
}
let retryTimer: ReturnType<typeof setTimeout> | undefined;

const memoryQueue = new Map<string, PlayRecord>();
let resets = 0;

const queueKey = (record: PlayRecord) => `${record.game}:${record.date}`;

function pendingQueue(): PlayRecord[] {
  const stored = listPendingRecords();
  const storedKeys = new Set(stored.map(queueKey));
  return [
    ...stored,
    ...[...memoryQueue.values()].filter(
      (record) => !storedKeys.has(queueKey(record)),
    ),
  ].sort((a, b) =>
    a.date === b.date
      ? queueKey(a).localeCompare(queueKey(b))
      : b.date.localeCompare(a.date),
  );
}

const settledListeners = new Set<() => void>();

export function onRecordSettled(listener: () => void): void {
  settledListeners.add(listener);
}

export const completionsPending = (): boolean => pendingQueue().length > 0;

export function flushPendingCompletions(record?: PlayRecord): Promise<void> {
  if (record?.pendingSync === true) {
    memoryQueue.set(queueKey(record), record);
  }
  if (flushing) {
    if (record?.pendingSync === true && retryIsOwned(flushEra)) {
      scheduleRetry();
    }
    return inFlight;
  }
  flushing = true;
  inFlight = flush();
  return inFlight;
}

// The caller also removes the stored records: this empties only the memory.
export function resetCompletionSync(): void {
  resets += 1;
  memoryQueue.clear();
  cancelRetries();
}

async function flush(): Promise<void> {
  const startedIn = era;
  const before = resets;
  const wanted = () => resets === before;
  flushEra = era;
  try {
    const pending = pendingQueue();
    if (pending.length === 0) {
      cancelRetries();
      return;
    }

    const apiUrl = apiBaseUrl(
      "the completion sync cannot run, results stay queued on this device",
    );
    if (!apiUrl) {
      return;
    }

    await ensureSession();

    let stillPending = false;
    for (const record of pending) {
      if (!wanted()) {
        break;
      }
      const verdict = await syncRecord(apiUrl, record, wanted);
      stillPending = verdict.stillPending || stillPending;

      if (verdict.capped) {
        stillPending = true;
        break;
      }
    }

    if (!retryIsOwned(startedIn)) {
      return;
    }
    if (stillPending || pendingQueue().length > 0) {
      scheduleRetry();
    } else {
      cancelRetries();
    }
  } finally {
    flushing = false;
  }
}

export function startCompletionSync(): () => void {
  const onOnline = () => {
    void flushPendingCompletions();
  };
  const onVisibility = () => {
    if (platform().lifecycle.isVisible()) {
      void flushPendingCompletions();
    }
  };

  const { lifecycle } = platform();
  const stopOnline = lifecycle.listen("online", onOnline);
  const stopVisibility = lifecycle.listen("visibility", onVisibility);
  consumers += 1;
  void flushPendingCompletions();

  return () => {
    stopOnline();
    stopVisibility();
    consumers -= 1;
    era += 1;
    if (consumers === 0) {
      cancelRetries();
    }
  };
}

interface SyncVerdict {
  readonly stillPending: boolean;

  readonly capped: boolean;
}

async function syncRecord(
  apiUrl: string,
  record: PlayRecord,
  wanted: () => boolean,
): Promise<SyncVerdict> {
  const body = buildBody(record);
  if (body === undefined) {
    console.error(
      `completion for ${record.game} ${record.date} has no submittable result to post; dropping it from the queue`,
    );
    settle(record, "rejected");
    return { stillPending: false, capped: false };
  }

  let response = await postJson(`${apiUrl}/completions`, body);
  if (response?.status === 401 && wanted()) {
    if ((await remintSession()) && wanted()) {
      response = await postJson(`${apiUrl}/completions`, body);
      if (response?.ok === true) {
        confirmSession();
      }
    }
  }

  if (response === undefined || !wanted()) {
    return { stillPending: true, capped: false };
  }

  if (response.ok) {
    return {
      stillPending: !(await acceptResponse(record, response, wanted)),
      capped: false,
    };
  }

  if (TERMINAL_STATUSES.has(response.status)) {
    console.error(
      `completion for ${record.game} ${record.date} was rejected with ${response.status}; it will not be retried`,
    );
    settle(record, "rejected");
    return { stillPending: false, capped: false };
  }

  return { stillPending: true, capped: response.status === CAPPED_STATUS };
}

function buildBody(record: PlayRecord): string | undefined {
  switch (record.game) {
    case "binairo":
    case "crossword":
    case "nonogram":
    case "queens":
    case "sudoku":
      return record.grid === undefined
        ? undefined
        : bodyOf(record, { grid: record.grid });
    case "termo":
      return bodyOf(record, {
        guesses: record.guesses.map((row) => row.guess),
      });
    case "minesweeper":
      return bodyOf(record, { hit: record.hit });
    default: {
      const unhandled: never = record;
      throw new Error(
        `no completion body builder for ${JSON.stringify(unhandled)}`,
      );
    }
  }
}

function bodyOf(
  record: PlayRecord,
  result: Readonly<Record<string, unknown>>,
): string | undefined {
  const parsed = completionRequestSchema.safeParse({
    game: record.game,
    date: record.date,
    ...result,
    elapsedMs: Math.min(Math.max(record.elapsedMs, 0), ELAPSED_CAP_MS),
    hintsUsed: record.hintsUsed,
  });
  return parsed.success ? JSON.stringify(parsed.data) : undefined;
}

async function acceptResponse(
  record: PlayRecord,
  response: HttpResponse,
  wanted: () => boolean,
): Promise<boolean> {
  let stored;
  try {
    stored = completionResponseSchema.parse(await response.json());
  } catch {
    console.error(
      `completion for ${record.game} ${record.date} came back 200 with an unreadable body; keeping it queued`,
    );
    return false;
  }
  if (!wanted()) {
    return false;
  }

  settle(
    stored.recorded
      ? record
      : {
          ...record,
          elapsedMs: stored.elapsedMs,
          hintsUsed: stored.hintsUsed,
        },
    "recorded",
  );
  return true;
}

function settle(record: PlayRecord, outcome: "recorded" | "rejected"): void {
  memoryQueue.delete(queueKey(record));
  writePlayRecord({ ...record, pendingSync: false, syncOutcome: outcome });
  for (const listener of settledListeners) {
    listener();
  }
}

function scheduleRetry(): void {
  if (retryTimer !== undefined) {
    return;
  }
  const delay = RETRY_DELAYS_MS[retryStep];
  if (delay === undefined) {
    return;
  }
  retryStep += 1;
  retryTimer = setTimeout(() => {
    retryTimer = undefined;

    if (!platform().lifecycle.isVisible()) {
      return;
    }
    void flushPendingCompletions();
  }, delay);
}

function cancelRetries(): void {
  if (retryTimer !== undefined) {
    clearTimeout(retryTimer);
    retryTimer = undefined;
  }
  retryStep = 0;
}
