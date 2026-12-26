import { dayResponseSchema, type DayResponse } from "@miolos/core";
import {
  onDayRead,
  refreshDayTruth,
  rereadDayTruth,
  resetDayTruth,
  seedDayTruth,
  useDayTruth,
} from "@miolos/play/day/day-truth";
import { todaySaoPauloDate } from "@miolos/play/i18n";
import { onRecordSettled } from "@miolos/play/play/sync";
import { useSyncExternalStore } from "react";

import { failure, type Failure } from "../platform/network";
import { readStored, writeStored } from "../platform/stored-json";

export type KnownDay =
  | { readonly state: "waiting"; readonly day: DayResponse | undefined }
  | { readonly state: "live"; readonly day: DayResponse }
  | {
      readonly state: "stored";
      readonly day: DayResponse;
      readonly because: Failure;
    }
  | { readonly state: "none"; readonly because: Failure };

const KEY = "miolos:day";

let known: KnownDay = { state: "waiting", day: undefined };
let latest: DayResponse | undefined;

const listeners = new Set<() => void>();

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

function show(next: KnownDay): void {
  known = next;
  for (const listener of listeners) {
    listener();
  }
}

function onRead(day: DayResponse | undefined): void {
  if (day !== undefined) {
    writeStored(KEY, day);
    latest = day;
    if (known.state !== "live" || known.day !== day) {
      show({ state: "live", day });
    }
  } else if (latest !== undefined) {
    show({ state: "stored", day: latest, because: failure() });
  } else {
    show({ state: "none", because: failure() });
  }
}

export function startKnownDay(): void {
  latest = readStored(KEY, dayResponseSchema);
  if (latest !== undefined) {
    seedDayTruth(latest);
    const clockAgrees = latest.date === todaySaoPauloDate(new Date());
    show({ state: "waiting", day: clockAgrees ? latest : undefined });
  }
  onDayRead(onRead);
  onRecordSettled(rereadDayTruth);
}

export function retryKnownDay(): void {
  show({ state: "waiting", day: latest });
  refreshDayTruth();
}

export function forgetKnownDay(): void {
  latest = undefined;
  resetDayTruth();
  show({ state: "waiting", day: undefined });
}

export function useKnownDay(): KnownDay {
  useDayTruth();
  return useSyncExternalStore(subscribe, () => known);
}
