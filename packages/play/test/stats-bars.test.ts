import type { TermoStats, TimedGameStats } from "@miolos/core";
import { describe, expect, it } from "vitest";

import { messages } from "../src/i18n";
import { BLANK_VALUE } from "../src/play/blank-value";
import { guessBars, timeBars, timedRows } from "../src/stats/stats-bars";
import { timeBuckets } from "../src/stats/time-buckets";

const BLOCK: TimedGameStats = {
  solved: 4,
  bestMs: 61_000,
  averageMs: null,
  averageSampleCount: 0,
  histogram: [1, 4, 2, 0, 0, 0],
};

const { rows, histogram, termo, emptyValue } = messages.stats;

describe("the statistics' drawings", () => {
  it("T-PLAY-S1404: the timed rows: best, average and solved, a dash where there is none", () => {
    expect(timedRows("sudoku", BLOCK)).toEqual([
      { label: rows.best, value: "01:01" },
      { label: rows.average, value: emptyValue },
      { label: rows.solved.sudoku, value: "4" },
    ]);
  });

  it("T-PLAY-S1405: rows not read yet are blank", () => {
    expect(timedRows("binairo", undefined).map((row) => row.value)).toEqual([
      BLANK_VALUE,
      BLANK_VALUE,
      BLANK_VALUE,
    ]);
  });

  it("T-PLAY-S1406: six time bars, each named and shared against the largest", () => {
    const bars = timeBars("sudoku", BLOCK);
    const buckets = timeBuckets("sudoku");
    expect(bars.map((bar) => bar.label)).toEqual(
      buckets.map((bucket) => bucket.label),
    );
    expect(bars[1]).toEqual({
      label: buckets[1]!.label,
      name: histogram.aria(buckets[1]!.name, 4),
      value: "4",
      share: 1,
    });
    expect(bars.map((bar) => bar.share)).toEqual([0.25, 1, 0.5, 0, 0, 0]);
    expect(
      timeBars("sudoku", undefined).map((bar) => [bar.value, bar.share]),
    ).toEqual(Array.from({ length: 6 }, () => [BLANK_VALUE, 0]));
  });

  it("T-PLAY-S1407: seven guess bars, the last one the fail row", () => {
    const block: TermoStats = {
      solved: 3,
      distribution: [0, 1, 2, 0, 0, 0, 1],
    };
    const bars = guessBars(block);
    expect(bars.map((bar) => bar.label)).toEqual([
      "1",
      "2",
      "3",
      "4",
      "5",
      "6",
      termo.fail,
    ]);
    expect(bars[2]).toEqual({
      label: "3",
      name: termo.rowAria(3, 2),
      value: "2",
      share: 1,
    });
    expect(bars[6]).toEqual({
      label: termo.fail,
      name: termo.failAria(1),
      value: "1",
      share: 0.5,
    });
    expect(guessBars(undefined).map((bar) => bar.share)).toEqual(
      Array.from({ length: 7 }, () => 0),
    );
  });
});
