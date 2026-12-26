import type { StatsResponse, TimedGameStats } from "@miolos/core";
import { describe, expect, it } from "vitest";

import { messages } from "../src/i18n";
import { closingLine, todayBar } from "../src/stats/result-stats";

const DATE = "2026-12-25";

const BLOCK: TimedGameStats = {
  solved: 3,
  bestMs: 60_000,
  averageMs: 400_000,
  averageSampleCount: 2,
  histogram: [1, 0, 0, 0, 0, 0],
};

const stats = (patch: Partial<TimedGameStats> = {}, date = DATE) =>
  ({
    date,
    sudoku: { ...BLOCK, ...patch },
    todayTermoGuesses: 3,
  }) as StatsResponse;

const sudoku = {
  game: "sudoku",
  date: DATE,
  stats: stats(),
  elapsedMs: 60_000,
  lost: false,
} as const;

const termo = { ...sudoku, game: "termo", elapsedMs: undefined } as const;

describe("today's bar", () => {
  it("T-PLAY-S1408: Termo marks the guess count, and the fail row when lost, read or not", () => {
    expect(todayBar(termo)).toBe(2);
    expect(todayBar({ ...termo, lost: true })).toBe(6);
    expect(todayBar({ ...termo, lost: true, stats: undefined })).toBe(6);
  });

  it("T-PLAY-S1409: Termo marks nothing for another day, no count or no statistics", () => {
    expect(todayBar({ ...termo, stats: stats({}, "2026-12-24") })).toBe(
      undefined,
    );
    expect(
      todayBar({
        ...termo,
        stats: { ...stats(), todayTermoGuesses: null },
      }),
    ).toBeUndefined();
    expect(todayBar({ ...termo, stats: undefined })).toBeUndefined();
  });

  it("T-PLAY-S1410: a timed game marks its time's bucket only when that bucket counts something", () => {
    expect(todayBar(sudoku)).toBe(0);
    expect(
      todayBar({ ...sudoku, stats: stats({ histogram: [0, 1, 0, 0, 0, 0] }) }),
    ).toBeUndefined();
  });

  it("T-PLAY-S1411: a loss, no time, another day or no statistics mark no bucket", () => {
    for (const patch of [
      { lost: true },
      { elapsedMs: undefined },
      { stats: stats({}, "2026-12-24") },
      { stats: undefined },
    ]) {
      expect(todayBar({ ...sudoku, ...patch })).toBeUndefined();
    }
  });
});

describe("the closing line", () => {
  it("T-PLAY-S1412: says faster or slower than the average", () => {
    expect(closingLine(sudoku)).toBe(messages.conclusion.closingFaster);
    expect(closingLine({ ...sudoku, elapsedMs: 500_000 })).toBe(
      messages.conclusion.closingSlower,
    );
  });

  it("T-PLAY-S1413: says nothing with under two samples, no average or a time equal to it", () => {
    expect(
      closingLine({ ...sudoku, stats: stats({ averageSampleCount: 1 }) }),
    ).toBeUndefined();
    expect(
      closingLine({ ...sudoku, stats: stats({ averageMs: null }) }),
    ).toBeUndefined();
    expect(closingLine({ ...sudoku, elapsedMs: 400_000 })).toBeUndefined();
  });

  it("T-PLAY-S1414: says nothing for a loss, no time, another day, no statistics or Termo", () => {
    for (const result of [
      { ...sudoku, lost: true },
      { ...sudoku, elapsedMs: undefined },
      { ...sudoku, stats: stats({}, "2026-12-24") },
      { ...sudoku, stats: undefined },
      termo,
    ]) {
      expect(closingLine(result)).toBeUndefined();
    }
  });
});
