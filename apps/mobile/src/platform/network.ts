import type { HttpRequest, HttpResponse } from "@miolos/play/platform";

import { isVisible, onAppState } from "./app-state";
import { apiUrl, sendRequest } from "./request";

export type Failure = "offline" | "server";

const PROBE_DELAYS_MS = [5_000, 10_000, 20_000, 40_000, 60_000] as const;
const CALM_MS = 120_000;

let online = true;
let step = 0;
let lastSilenceAt = -Infinity;
let probing = false;
let timer: ReturnType<typeof setTimeout> | undefined;
let stopWatching: (() => void) | undefined;

const listeners = new Set<() => void>();

export const isOnline = (): boolean => online;

export const failure = (): Failure => (online ? "server" : "offline");

export function onOnline(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export async function send(
  url: string,
  request?: Partial<HttpRequest>,
): Promise<HttpResponse> {
  const response = await observed(url, request);
  // Another route may answer while one never does: only a calm spell resets.
  if (response.ok && performance.now() - lastSilenceAt > CALM_MS) {
    step = 0;
  }
  return response;
}

async function observed(
  url: string,
  request?: Partial<HttpRequest>,
): Promise<HttpResponse> {
  try {
    const response = await sendRequest(url, request);
    online = true;
    if (response.ok) {
      recover();
    }
    return response;
  } catch (error) {
    online = false;
    lastSilenceAt = performance.now();
    stopWatching ??= onAppState(() => true, onVisibility);
    scheduleProbe();
    throw error;
  }
}

function recover(): void {
  if (stopWatching === undefined) {
    return;
  }
  stopWatching();
  stopWatching = undefined;
  cancelProbe();
  for (const listener of [...listeners]) {
    listener();
  }
}

function onVisibility(): void {
  cancelProbe();
  if (isVisible()) {
    void probe();
  }
}

function cancelProbe(): void {
  clearTimeout(timer);
  timer = undefined;
}

function scheduleProbe(): void {
  if (timer !== undefined || probing || !isVisible()) {
    return;
  }
  const delay = PROBE_DELAYS_MS[Math.min(step, PROBE_DELAYS_MS.length - 1)];
  step += 1;
  timer = setTimeout(() => {
    timer = undefined;
    void probe();
  }, delay);
}

async function probe(): Promise<void> {
  if (probing) {
    return;
  }
  probing = true;
  await observed(`${apiUrl()}/app/status`).catch(() => {});
  probing = false;
  if (stopWatching !== undefined) {
    scheduleProbe();
  }
}
