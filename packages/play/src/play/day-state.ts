import {
  GAMES,
  mergeDayState,
  recordFor,
  type DayGameState,
  type DayGameStatus,
  type DayResponse,
  type Game,
} from "@miolos/core";
import { useCallback, useMemo, useSyncExternalStore } from "react";

import { useDayTruth } from "../day/day-truth";
import { isPlayedRecord, readPlayRecord } from "./play-record";
import { termoOutcome } from "./termo-outcome";
import { subscribeToPlayRecords } from "./use-record-snapshot";

export type DayStatus = DayGameStatus;

export interface DayEntry {
  readonly status: DayStatus;

  readonly elapsedMs: number | undefined;

  readonly result?: string;
}

const PENDING: DayEntry = { status: "pending", elapsedMs: undefined };

const NOTHING_DONE: Readonly<Record<Game, DayEntry>> = recordFor(
  GAMES,
  () => PENDING,
);

export function readDayState(
  date: string,
  server?: DayResponse,
): Readonly<Record<Game, DayEntry>> {
  return applyDayTruth(
    recordFor(GAMES, (game) => entryFor(game, date)),
    date,
    server,
  );
}

function applyDayTruth(
  local: Readonly<Record<Game, DayEntry>>,
  date: string,
  server: DayResponse | undefined,
): Readonly<Record<Game, DayEntry>> {
  if (server === undefined || server.date !== date) {
    return local;
  }
  const merged = mergeDayState(
    recordFor(GAMES, (game) => local[game].status),
    recordFor(GAMES, (game) => server.games[game].status),
  );
  const next: Readonly<Record<Game, DayEntry>> = recordFor(GAMES, (game) =>
    entryFromMerge(local[game], merged[game], server.games[game]),
  );
  return GAMES.every((game) => next[game] === local[game]) ? local : next;
}

function entryFromMerge(
  local: DayEntry,
  status: DayStatus,
  claim: DayGameState,
): DayEntry {
  const elapsedMs =
    claim.status === "pending"
      ? local.elapsedMs
      : status === "completed"
        ? claim.elapsedMs
        : undefined;
  return status === local.status && elapsedMs === local.elapsedMs
    ? local
    : { status, elapsedMs };
}

export function completedGames(
  state: Readonly<Record<Game, DayEntry>>,
): ReadonlySet<Game> {
  return new Set(GAMES.filter((game) => state[game].status === "completed"));
}

export function useDayState(date: string): Readonly<Record<Game, DayEntry>> {
  const local = useSyncExternalStore(
    subscribeToPlayRecords,
    useCallback(() => dayStateSnapshot(date), [date]),
    serverDayState,
  );

  const truth = useDayTruth();
  return useMemo(() => applyDayTruth(local, date, truth), [local, date, truth]);
}

export function useServerDayClaim(
  date: string,
  game: Game,
): DayGameState | undefined {
  const truth = useDayTruth();
  if (truth === undefined || truth.date !== date) {
    return undefined;
  }
  const claim = truth.games[game];
  return claim.status === "pending" ? undefined : claim;
}

export function useServerDoneGames(date: string): readonly Game[] | undefined {
  const truth = useDayTruth();
  return useMemo(
    () =>
      truth === undefined || truth.date !== date
        ? undefined
        : GAMES.filter((game) => truth.games[game].status !== "pending"),
    [truth, date],
  );
}

export { refreshDayTruth as refreshServerDay } from "../day/day-truth";

function entryFor(game: Game, date: string): DayEntry {
  const record = readPlayRecord(game, date);
  if (record === undefined || !record.concluded) {
    return PENDING;
  }
  if (isPlayedRecord(record)) {
    return { status: "played", elapsedMs: undefined };
  }
  return record.game === "termo"
    ? {
        status: "completed",
        elapsedMs: undefined,
        result: termoOutcome(record.guesses.length).detail,
      }
    : { status: "completed", elapsedMs: record.elapsedMs };
}

const serverDayState = (): Readonly<Record<Game, DayEntry>> => NOTHING_DONE;

let cachedDayState:
  | { readonly date: string; readonly state: Readonly<Record<Game, DayEntry>> }
  | undefined;

function dayStateSnapshot(date: string): Readonly<Record<Game, DayEntry>> {
  const next = readDayState(date);
  const cached = cachedDayState;
  if (cached?.date === date && sameDayState(cached.state, next)) {
    return cached.state;
  }
  cachedDayState = { date, state: next };
  return next;
}

function sameDayState(
  previous: Readonly<Record<Game, DayEntry>>,
  next: Readonly<Record<Game, DayEntry>>,
): boolean {
  return GAMES.every(
    (game) =>
      previous[game].status === next[game].status &&
      previous[game].elapsedMs === next[game].elapsedMs &&
      previous[game].result === next[game].result,
  );
}
