import { describe, expect, it } from "vitest";

import {
  fullDaysResponseSchema,
  statsCalendarResponseSchema,
  statsResponseSchema,
  TIMED_GAMES,
  type StatsCalendarResponse,
  type StatsResponse,
} from "../src/index";

const timedZero: StatsResponse["binairo"] = {
  solved: 0,
  bestMs: null,
  averageMs: null,
  averageSampleCount: 0,
  histogram: [0, 0, 0, 0, 0, 0],
};

const validStats: StatsResponse = {
  date: "2026-08-13",
  binairo: {
    solved: 5,
    bestMs: 50_000,
    averageMs: 200_000,
    averageSampleCount: 2,
    histogram: [2, 0, 1, 0, 1, 0],
  },
  sudoku: timedZero,
  nonogram: timedZero,
  crossword: timedZero,
  queens: timedZero,
  minesweeper: timedZero,
  termo: { solved: 5, distribution: [1, 0, 0, 2, 0, 0, 2] },
  perfectDays: 1,
  todayTermoGuesses: 4,
};

const validCalendar: StatsCalendarResponse = {
  days: [
    { date: "2026-08-12", state: "onTime", perfect: true },
    { date: "2026-08-13", state: "missed", perfect: false },
  ],
};

describe("statsResponseSchema / statsCalendarResponseSchema (plan 033 §3.3)", () => {
  it("T-CORE-S69: both schemas drop unknown keys at every level, tuple lengths 6/7 exact, enums closed, ranges enforced, the calendar envelope-free and never empty", () => {
    expect(statsResponseSchema.parse(validStats)).toEqual(validStats);
    expect(statsCalendarResponseSchema.parse(validCalendar)).toEqual(
      validCalendar,
    );

    expect(
      statsResponseSchema.parse({
        ...validStats,
        medals: [],
        binairo: { ...validStats.binairo, worstMs: 1 },
        termo: { ...validStats.termo, averageMs: 1 },
      }),
    ).toStrictEqual(validStats);

    for (const histogram of [
      [0, 0, 0, 0, 0],
      [0, 0, 0, 0, 0, 0, 0],
    ]) {
      expect(
        statsResponseSchema.safeParse({
          ...validStats,
          sudoku: { ...timedZero, histogram },
        }).success,
      ).toBe(false);
    }
    for (const distribution of [
      [0, 0, 0, 0, 0, 0],
      [0, 0, 0, 0, 0, 0, 0, 0],
    ]) {
      expect(
        statsResponseSchema.safeParse({
          ...validStats,
          termo: { solved: 0, distribution },
        }).success,
      ).toBe(false);
    }

    const withoutSampleCount = {
      solved: timedZero.solved,
      bestMs: timedZero.bestMs,
      averageMs: timedZero.averageMs,
      histogram: timedZero.histogram,
    };
    expect(
      statsResponseSchema.safeParse({
        ...validStats,
        sudoku: withoutSampleCount,
      }).success,
    ).toBe(false);

    expect(
      statsResponseSchema.safeParse({ ...validStats, todayTermoGuesses: null })
        .success,
    ).toBe(true);
    for (const guesses of [0, 7, 3.5]) {
      expect(
        statsResponseSchema.safeParse({
          ...validStats,
          todayTermoGuesses: guesses,
        }).success,
      ).toBe(false);
    }

    expect(
      statsCalendarResponseSchema.safeParse({
        days: [{ date: "2026-08-13", state: "pending", perfect: false }],
      }).success,
    ).toBe(false);

    expect(
      statsCalendarResponseSchema.parse({
        date: "2026-08-13",
        since: "2026-08-12",
        days: validCalendar.days.map((day) => ({ ...day, streak: 1 })),
      }),
    ).toStrictEqual(validCalendar);

    expect(statsCalendarResponseSchema.safeParse({ days: [] }).success).toBe(
      false,
    );
  });

  it("T-CORE-S128: every timed game, the crossword included, is a required timed block", () => {
    for (const game of TIMED_GAMES) {
      const without: Partial<StatsResponse> = { ...validStats };
      delete without[game];
      expect(statsResponseSchema.safeParse(without).success, game).toBe(false);
    }
    expect(
      statsResponseSchema.safeParse({
        ...validStats,
        crossword: { solved: 0, distribution: [0, 0, 0, 0, 0, 0, 0] },
      }).success,
    ).toBe(false);
  });

  it("T-CORE-S69a: a calendar day must be a real day — a shape-valid non-day fails the parse instead of reaching a throwing parser", () => {
    for (const date of ["0000-00-00", "0000-01-01", "2026-02-30"]) {
      expect(
        statsCalendarResponseSchema.safeParse({
          days: [{ date, state: "missed", perfect: false }],
        }).success,
      ).toBe(false);
    }

    expect(
      statsResponseSchema.safeParse({ ...validStats, date: "0000-00-00" })
        .success,
    ).toBe(true);
  });

  it("T-CORE-S197: the full-days contract is { dates } of real days, a missing key refused and an extra one dropped", () => {
    expect(
      fullDaysResponseSchema.safeParse({ dates: ["2026-08-12", "2026-08-13"] })
        .success,
    ).toBe(true);
    expect(fullDaysResponseSchema.safeParse({ dates: [] }).success).toBe(true);

    expect(fullDaysResponseSchema.safeParse({}).success).toBe(false);
    expect(fullDaysResponseSchema.parse({ dates: [], count: 0 })).toStrictEqual(
      { dates: [] },
    );
    expect(
      fullDaysResponseSchema.safeParse({ dates: ["2026-02-30"] }).success,
    ).toBe(false);
  });
});
