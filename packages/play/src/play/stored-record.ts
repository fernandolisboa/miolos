import type { Game } from "@miolos/core";

import { platform } from "../platform";
import {
  readPlayRecord,
  writePlayRecord,
  type PlayRecord,
} from "./play-record";
import { elapsedMs } from "./timer";
import type { LifecycleAction, PlayCore } from "./types";

export interface FollowedRecord {
  readonly game: Game;
  readonly date: string;
  readonly dispatch: (action: LifecycleAction) => void;
  readonly current: () => PlayCore;
  readonly claimed: () => boolean;
}

export type StoredRecord = ReturnType<typeof followStoredRecord>;

function boardOf(record: PlayRecord): string {
  return JSON.stringify(
    { ...record, elapsedMs: 0, pendingSync: false, syncOutcome: "pending" },
    sortedKeys,
  );
}

// A built record and the parsed one order their keys differently.
function sortedKeys(_key: string, value: unknown): unknown {
  if (value === null || typeof value !== "object" || Array.isArray(value)) {
    return value;
  }
  return Object.fromEntries(
    Object.entries(value).sort(([a], [b]) => a.localeCompare(b)),
  );
}

// One screen's view of a record other tabs also write, see ADR-0200.
export function followStoredRecord({
  game,
  date,
  dispatch,
  current,
  claimed,
}: FollowedRecord) {
  let seen: string | undefined;
  let finished = false;
  let behind: PlayCore | undefined;

  const read = () => readPlayRecord(game, date);
  const isForeign = (stored: PlayRecord) => boardOf(stored) !== seen;

  const look = (stored: PlayRecord | undefined) => {
    seen = stored && boardOf(stored);
  };

  const resume = (stored: PlayRecord | undefined) => {
    if (
      platform().lifecycle.isVisible() &&
      !claimed() &&
      stored?.concluded !== true
    ) {
      dispatch({ type: "resume", now: Date.now(), floorMs: stored?.elapsedMs });
    }
  };

  const adopt = (stored: PlayRecord, showing: boolean) => {
    behind = current();
    look(stored);
    finished = stored.concluded;
    const now = Date.now();
    const record = stored.concluded
      ? stored
      : {
          ...stored,
          elapsedMs: Math.max(stored.elapsedMs, elapsedMs(behind.timer, now)),
        };
    dispatch({ type: "restore", record, now });
    if (showing) {
      resume(stored);
    }
  };

  const write = (record: PlayRecord, stored: PlayRecord | undefined) => {
    const merged = {
      ...record,
      elapsedMs: Math.max(record.elapsedMs, stored?.elapsedMs ?? 0),
    };
    writePlayRecord(merged);
    // Read back: a refused write must not make the old board look foreign.
    look(read());
    return merged;
  };

  const follow = () => {
    if (current().status !== "playing") {
      return;
    }
    const stored = read();
    if (stored !== undefined && isForeign(stored)) {
      adopt(stored, true);
    } else {
      resume(stored);
    }
  };

  return {
    get finished() {
      return finished;
    },

    // True while `state` predates a board already taken from the store.
    isBehind: (state: PlayCore) => state === behind,

    open(): PlayRecord | undefined {
      const stored = read();
      look(stored);
      finished = stored?.concluded === true;
      return stored;
    },

    follow,

    save(state: PlayCore, record: PlayRecord, showing: boolean): void {
      if (state === behind) {
        return;
      }
      const stored = read();
      if (stored !== undefined) {
        if (isForeign(stored)) {
          adopt(stored, showing);
          return;
        }
        const nothingNew =
          boardOf(record) === seen &&
          (state.timer.runningSince !== null ||
            record.elapsedMs <= stored.elapsedMs);
        if (stored.concluded || nothingNew) {
          return;
        }
      }
      write(record, stored);
    },

    conclude(record: PlayRecord): PlayRecord | undefined {
      const stored = read();
      if (stored?.concluded === true) {
        adopt(stored, false);
        return undefined;
      }
      return write(record, stored);
    },
  };
}
