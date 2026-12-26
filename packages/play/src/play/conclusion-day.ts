import type { Game } from "@miolos/core";

import { formatElapsed, messages, playRoutes, type Route } from "../i18n";
import { DAY_GAMES } from "./day-games";
import type { DayEntry } from "./day-state";
import type { ConclusionCopy, ConclusionOutcome } from "./types";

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
  return {
    status: outcome.state === "lost" ? "played" : "completed",
    elapsedMs: undefined,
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
    return entry.elapsedMs === undefined
      ? dayCard.done
      : formatElapsed(entry.elapsedMs);
  }
  return entry.status === "played" ? dayCard.played : dayCard.missing;
}
