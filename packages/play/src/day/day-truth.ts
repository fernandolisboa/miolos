"use client";

import { GAMES, type DayResponse } from "@miolos/core";
import { useSyncExternalStore } from "react";

import { platform } from "../platform";
import { ensureSession } from "../session/bootstrap";
import { fetchDayTruth } from "./day-client";

let payload: DayResponse | undefined;

const listeners = new Set<() => void>();

const readListeners = new Set<(day: DayResponse | undefined) => void>();

let inFlight = false;

let readAgain = false;

let mintRepairSpent = false;

let resets = 0;

function getSnapshot(): DayResponse | undefined {
  return payload;
}

function getServerSnapshot(): DayResponse | undefined {
  return undefined;
}

function sameGame(
  previous: DayResponse["games"]["termo"],
  next: DayResponse["games"]["termo"],
): boolean {
  return (
    previous.status === next.status &&
    previous.elapsedMs === next.elapsedMs &&
    previous.hintsUsed === next.hintsUsed &&
    previous.motifName === next.motifName &&
    previous.motifTones === next.motifTones
  );
}

function samePayload(previous: DayResponse, next: DayResponse): boolean {
  return (
    previous.date === next.date &&
    GAMES.every((game) => sameGame(previous.games[game], next.games[game]))
  );
}

function refresh(): void {
  if (inFlight) {
    return;
  }
  inFlight = true;
  const before = resets;
  let noTruthYet = false;
  void fetchDayTruth()
    .then((next) => {
      if (resets !== before) {
        return;
      }
      noTruthYet = next === undefined && payload === undefined;
      if (
        next !== undefined &&
        (payload === undefined || !samePayload(payload, next))
      ) {
        payload = next;
        for (const listener of listeners) {
          listener();
        }
      }
      for (const listener of readListeners) {
        listener(next && payload);
      }
    })
    .catch(() => {})
    .finally(() => {
      if (resets !== before) {
        return;
      }
      inFlight = false;
      if (readAgain) {
        readAgain = false;
        refresh();
        return;
      }
      if (noTruthYet && !mintRepairSpent) {
        mintRepairSpent = true;
        void ensureSession().then(
          () => {
            refresh();
          },
          () => {},
        );
      }
    });
}

const POLL_INTERVAL_MS = 60_000;

let pollTimer: ReturnType<typeof setInterval> | undefined;

function startPoll(): void {
  if (pollTimer !== undefined) {
    return;
  }
  pollTimer = setInterval(refresh, POLL_INTERVAL_MS);
}

function stopPoll(): void {
  if (pollTimer === undefined) {
    return;
  }
  clearInterval(pollTimer);
  pollTimer = undefined;
}

function onVisibilityChange(): void {
  if (platform().lifecycle.isVisible()) {
    startPoll();
    refresh();
  } else {
    stopPoll();
  }
}

let stopListening: readonly (() => void)[] = [];

function subscribe(onStoreChange: () => void): () => void {
  const wasEmpty = listeners.size === 0;
  listeners.add(onStoreChange);
  if (wasEmpty) {
    const { lifecycle } = platform();
    stopListening = [
      lifecycle.listen("visibility", onVisibilityChange),
      lifecycle.listen("focus", refresh),
      lifecycle.listen("online", refresh),
    ];
    if (lifecycle.isVisible()) {
      startPoll();
    }
    refresh();
  }
  return () => {
    listeners.delete(onStoreChange);
    if (listeners.size === 0) {
      for (const stop of stopListening) {
        stop();
      }
      stopPoll();
    }
  };
}

export function useDayTruth(): DayResponse | undefined {
  return useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
}

export function refreshDayTruth(): void {
  refresh();
}

export function rereadDayTruth(): void {
  readAgain = inFlight;
  refresh();
}

export function resetDayTruth(): void {
  resets += 1;
  inFlight = false;
  readAgain = false;
  payload = undefined;
  for (const listener of listeners) {
    listener();
  }
}

export function seedDayTruth(day: DayResponse): void {
  payload ??= day;
}

export function onDayRead(
  listener: (day: DayResponse | undefined) => void,
): void {
  readListeners.add(listener);
}
