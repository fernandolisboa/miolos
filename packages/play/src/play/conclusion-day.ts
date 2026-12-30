import type { Game } from "@miolos/core";

import { formatElapsed, messages, playRoutes, type Route } from "../i18n";
import { DAY_GAMES } from "./day-games";
import type { DayEntry } from "./day-state";
import { termoOutcome } from "./termo-outcome";
import type { ConclusionCopy, ConclusionOutcome } from "./types";

export const DAY_CHIP_ROWS: readonly (readonly Game[])[] = [
  DAY_GAMES.slice(0, 2),
  DAY_GAMES.slice(2, 5),
  DAY_GAMES.slice(5),
];

export function playedOutcome(
  copy: ConclusionCopy,
  played: boolean,
): ConclusionOutcome | undefined {
  return played ? copy.played : undefined;
}

export function endedEntry(
  outcome: ConclusionOutcome | undefined,
  elapsedMs: number | undefined,
): DayEntry {
  if (outcome === undefined) {
    return { status: "completed", elapsedMs };
  }
  return outcome.state === "lost"
    ? { status: "played", elapsedMs: undefined }
    : { status: "completed", elapsedMs: undefined, result: outcome.detail };
}

export function dayEntries({
  day,
  ended,
  termoGuesses,
}: {
  readonly day: Readonly<Record<Game, DayEntry>>;
  readonly ended?: { readonly game: Game; readonly entry: DayEntry };
  readonly termoGuesses: number | null;
}): (game: Game) => DayEntry {
  return (game) => {
    const isEnded = game === ended?.game;
    const entry = isEnded ? ended.entry : day[game];
    // The server's count wins (ADR-0060), except where the chip must match the stamp.
    return game === "termo" &&
      entry.status === "completed" &&
      termoGuesses !== null &&
      !(isEnded && entry.result !== undefined)
      ? { ...entry, result: termoOutcome(termoGuesses).detail }
      : entry;
  };
}

export function nextPendingDaily(
  entryOf: (game: Game) => DayEntry,
): { readonly game: Game; readonly route: Route } | undefined {
  const game = DAY_GAMES.find(
    (candidate) => entryOf(candidate).status === "pending",
  );
  return game === undefined ? undefined : { game, route: playRoutes[game] };
}

export function chipValue(entry: DayEntry): string {
  const { dayCard } = messages.conclusion;
  if (entry.status === "completed") {
    return (
      entry.result ??
      (entry.elapsedMs === undefined
        ? dayCard.done
        : formatElapsed(entry.elapsedMs))
    );
  }
  return entry.status === "played" ? dayCard.played : dayCard.missing;
}
