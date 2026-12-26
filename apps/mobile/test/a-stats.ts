import { recordFor, TIMED_GAMES, type StatsResponse } from "@miolos/core";

import { TODAY } from "./a-day";

export const statsOf = (todayTermoGuesses: number | null): StatsResponse => ({
  date: TODAY,
  ...recordFor(TIMED_GAMES, () => ({
    solved: 0,
    bestMs: null,
    averageMs: null,
    averageSampleCount: 0,
    histogram: [0, 0, 0, 0, 0, 0] as [
      number,
      number,
      number,
      number,
      number,
      number,
    ],
  })),
  termo: { solved: 1, distribution: [0, 0, 1, 0, 0, 0, 0] },
  perfectDays: 0,
  todayTermoGuesses,
});
