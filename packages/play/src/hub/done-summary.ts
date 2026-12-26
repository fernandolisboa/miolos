import { TERMO_MAX_GUESSES, type Game, type StatsResponse } from "@miolos/core";

import { formatElapsed, messages } from "../i18n";
import { BLANK_VALUE } from "../play/blank-value";
import type { DayEntry } from "../play/day-state";

const { hoje, games } = messages;

export interface DoneView {
  readonly chip: string;
  readonly result: string | undefined;
  readonly label: string;
}

export function doneView(game: Game, entry: DayEntry): DoneView {
  const { name } = games[game];
  if (entry.status === "played") {
    return {
      chip: hoje.played,
      result: undefined,
      label: hoje.playedAria(name),
    };
  }
  const result =
    entry.elapsedMs === undefined ? undefined : formatElapsed(entry.elapsedMs);
  return {
    chip: hoje.done,
    result,
    label:
      result === undefined
        ? hoje.completedAria(name)
        : hoje.doneAria(name, result),
  };
}

export const termoGuessesOn = (
  stats: StatsResponse | null | undefined,
  date: string,
): number | null => (stats?.date === date ? stats.todayTermoGuesses : null);

export function termoDoneView(
  stats: StatsResponse | null | undefined,
  date: string,
): DoneView {
  const { name } = games.termo;
  const guesses = termoGuessesOn(stats, date);
  if (guesses !== null) {
    return {
      chip: hoje.done,
      result: `${String(guesses)}/${String(TERMO_MAX_GUESSES)}`,
      label: hoje.doneGuessesAria(name, guesses),
    };
  }
  return {
    chip: hoje.done,
    result: stats === undefined ? BLANK_VALUE : undefined,
    label: hoje.completedAria(name),
  };
}
