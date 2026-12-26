import { gameSettingsStateResponseSchema } from "@miolos/core";

import { apiGet, apiPostRaw } from "../api/client";
import { ensureSession } from "../session/bootstrap";
import {
  hasStoredSettings,
  readSettings,
  settingsFrom,
  subscribeInTab,
  writeSettings,
} from "./settings";
import { readSyncState, writeSyncState } from "./sync-state";

const PUSH_DELAY_MS = 800;
const ABSENCE = "settings sync skipped, this device keeps its own copy";

interface Run {
  reading: boolean;
  readonly ready: Promise<void>;
  readonly stop: () => void;
}

let running: Run | null = null;
let neverRead = false;
let lastSynced: string | undefined;
let timer: ReturnType<typeof setTimeout> | undefined;

const current = (): string => JSON.stringify(readSettings());

function markPending(pending: boolean): void {
  const state = readSyncState();
  if (state.on && state.pending !== pending) {
    writeSyncState({ on: true, pending });
  }
}

async function push(): Promise<boolean> {
  if (!readSyncState().on) {
    return true;
  }
  const sent = current();
  const response = await apiPostRaw(
    "/account/game-settings",
    { settings: readSettings() },
    ABSENCE,
  );
  if (response === undefined || response.status >= 500) {
    return false;
  }
  if (response.ok) {
    lastSynced = sent;
  }
  markPending(current() !== sent);
  return response.ok;
}

function onLocalChange(): void {
  if (current() === lastSynced) {
    return;
  }
  markPending(true);
  clearTimeout(timer);
  timer = setTimeout(() => {
    void push();
  }, PUSH_DELAY_MS);
}

async function reconcile(baseline: string): Promise<boolean> {
  await ensureSession();
  if (readSyncState().pending) {
    return push();
  }
  const remote = await apiGet(
    "/account/game-settings/state",
    gameSettingsStateResponseSchema,
    ABSENCE,
  );
  if (remote === undefined) {
    return false;
  }
  if (!readSyncState().on || current() !== baseline) {
    return true;
  }
  if (remote.settings === null) {
    if (hasStoredSettings()) {
      markPending(true);
      await push();
    }
    return true;
  }
  const settings = settingsFrom(remote.settings);
  lastSynced = JSON.stringify(settings);
  writeSettings(settings);
  markPending(false);
  return true;
}

export function startSettingsSync(): Promise<void> {
  if (running) {
    return running.ready;
  }
  const leave = subscribeInTab(onLocalChange);
  const baseline = current();
  lastSynced = baseline;
  const run: Run = {
    reading: true,
    ready: reconcile(baseline).then((read) => {
      if (running !== run) {
        return;
      }
      run.reading = false;
      if (read) {
        neverRead = false;
      } else if (neverRead) {
        markPending(false);
        run.stop();
      }
    }),
    stop: () => {
      leave();
      clearTimeout(timer);
      running = null;
    },
  };
  running = run;
  return run.ready;
}

export function resyncSettings(): Promise<void> {
  if (running?.reading === false) {
    running.stop();
  }
  return startSettingsSync();
}

export function turnSyncOn(): Promise<void> {
  neverRead = true;
  writeSyncState({ on: true, pending: false });
  return startSettingsSync();
}

export function turnSyncOff(): void {
  running?.stop();
  writeSyncState({ on: false, pending: false });
}
