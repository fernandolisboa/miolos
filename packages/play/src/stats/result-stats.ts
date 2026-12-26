import { timeBucketIndex, type Game, type StatsResponse } from "@miolos/core";

import { messages } from "../i18n";

interface Result {
  readonly game: Game;
  readonly date: string;
  readonly stats: StatsResponse | undefined;
  readonly elapsedMs: number | undefined;
  readonly lost: boolean;
}

export function todayBar(result: Result): number | undefined {
  const { game, date, stats, elapsedMs, lost } = result;
  const today = stats?.date === date ? stats : undefined;
  if (game === "termo") {
    if (lost) {
      return 6;
    }
    const guesses = today?.todayTermoGuesses ?? null;
    return guesses === null ? undefined : guesses - 1;
  }
  if (lost || elapsedMs === undefined || today === undefined) {
    return undefined;
  }
  const bucket = timeBucketIndex(game, elapsedMs);
  return (today[game].histogram[bucket] ?? 0) > 0 ? bucket : undefined;
}

export function closingLine(result: Result): string | undefined {
  const { game, date, stats, elapsedMs, lost } = result;
  if (
    game === "termo" ||
    lost ||
    elapsedMs === undefined ||
    stats?.date !== date
  ) {
    return undefined;
  }
  const { averageMs, averageSampleCount } = stats[game];
  if (averageSampleCount < 2 || averageMs === null || elapsedMs === averageMs) {
    return undefined;
  }
  return elapsedMs < averageMs
    ? messages.conclusion.closingFaster
    : messages.conclusion.closingSlower;
}
