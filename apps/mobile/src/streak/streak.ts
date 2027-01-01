import type { DayResponse, StreakResponse } from "@miolos/core";
import { onDayRead } from "@miolos/play/day/day-truth";
import { onRecordSettled } from "@miolos/play/play/sync";
import { fetchStreak } from "@miolos/play/streak/streak-client";
import { useSyncExternalStore } from "react";

import { noteStreak } from "../account/phone-account";
import { onAccountReplaced } from "../platform/session";

let streak: StreakResponse | undefined;
let due = true;
let latest = 0;
let lastDay: DayResponse | undefined;

const listeners = new Set<() => void>();

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

function show(next: StreakResponse | undefined): void {
  streak = next;
  for (const listener of listeners) {
    listener();
  }
}

async function read(): Promise<void> {
  const request = ++latest;
  const next = await fetchStreak();
  if (next !== undefined && request === latest) {
    due = false;
    noteStreak(next.streak);
    show(next);
  }
}

function readAfresh(): void {
  latest += 1;
  due = true;
  show(undefined);
}

// The day is read again after each settled record, and that read asks here.
export function startStreak(): void {
  onRecordSettled(readAfresh);
  onAccountReplaced(() => {
    readAfresh();
    void read();
  });
  onDayRead((day) => {
    if (day === undefined) {
      return;
    }
    if (lastDay !== undefined && day.date !== lastDay.date) {
      readAfresh();
    }
    due ||= day !== lastDay;
    lastDay = day;
    if (due) {
      void read();
    }
  });
}

export function useStreak(): StreakResponse | undefined {
  return useSyncExternalStore(subscribe, () => streak);
}
