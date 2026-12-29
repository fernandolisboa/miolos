import {
  MEDAL_DEFINITIONS,
  ORIGINAL_GAMES,
  statsResponseSchema,
  type CalendarDay,
} from "@miolos/core";
import { describe, expect, it } from "vitest";

import { formatLongDate, messages } from "../src/i18n";
import { artOf, earnedMedals } from "../src/medals/art";
import { BLANK_VALUE } from "../src/play/blank-value";
import { dayAria, marksByDate, shownMarks } from "../src/stats/day-marks";
import { gameStats, hasNoResults } from "../src/stats/game-stats";

const { stats: copy } = messages;

const TIMED = {
  solved: 7,
  bestMs: 238_000,
  averageMs: null,
  averageSampleCount: 0,
  histogram: [1, 0, 5, 0, 0, 1],
};

const STATS = statsResponseSchema.parse({
  date: "2026-08-02",
  binairo: TIMED,
  sudoku: TIMED,
  nonogram: TIMED,
  crossword: TIMED,
  queens: TIMED,
  minesweeper: TIMED,
  termo: { solved: 12, distribution: [0, 1, 4, 5, 2, 0, 3] },
  perfectDays: 2,
  todayTermoGuesses: null,
});

describe("a game's rows and bars", () => {
  it("T-PLAY-S1495: a timed game shows best, average and solved, an absent time as a dash", () => {
    expect(gameStats("sudoku", STATS).rows).toEqual([
      { label: copy.rows.best, value: "03:58" },
      { label: copy.rows.average, value: copy.emptyValue },
      { label: copy.rows.solved.sudoku, value: "7" },
    ]);
  });

  it("T-PLAY-S1496: its bars are the game's own time buckets with their counts", () => {
    const { bars } = gameStats("sudoku", STATS);
    expect(bars.map((bar) => bar.value)).toEqual([
      "1",
      "0",
      "5",
      "0",
      "0",
      "1",
    ]);
    expect(bars.map((bar) => bar.label)).toEqual([
      "<4",
      "4–6",
      "6–8",
      "8–12",
      "12–16",
      ">16",
    ]);
    expect(bars[2]?.name).toBe(copy.histogram.aria("entre 6 e 8 minutos", 5));
  });

  it("T-PLAY-S1497: Termo shows the solved count and seven rows, the last for a miss", () => {
    const { rows, bars } = gameStats("termo", STATS);
    expect(rows).toEqual([{ label: copy.rows.solved.termo, value: "12" }]);
    expect(bars.map((bar) => bar.label)).toEqual([
      "1",
      "2",
      "3",
      "4",
      "5",
      "6",
      copy.termo.fail,
    ]);
    expect(bars[3]?.name).toBe(copy.termo.rowAria(4, 5));
    expect(bars[6]?.name).toBe(copy.termo.failAria(3));
  });

  it("T-PLAY-S1498: waiting keeps every row and bar with blank values", () => {
    for (const game of ["sudoku", "termo"] as const) {
      const waiting = gameStats(game, undefined);
      expect(waiting.rows.map((row) => row.value)).toEqual(
        waiting.rows.map(() => BLANK_VALUE),
      );
      expect(waiting.bars).toHaveLength(game === "termo" ? 7 : 6);
      expect(waiting.bars.every((bar) => bar.share === 0)).toBe(true);
    }
  });
});

describe("an account with nothing to show", () => {
  const none = {
    solved: 0,
    bestMs: null,
    averageMs: null,
    averageSampleCount: 0,
    histogram: [0, 0, 0, 0, 0, 0],
  };
  const zero = statsResponseSchema.parse({
    ...STATS,
    binairo: none,
    sudoku: none,
    nonogram: none,
    crossword: none,
    queens: none,
    minesweeper: none,
    termo: { solved: 0, distribution: [0, 0, 0, 0, 0, 0, 0] },
    perfectDays: 0,
  });

  it("T-PLAY-S1540: has no result until one game is solved, or a Termo is lost", () => {
    expect(hasNoResults(zero)).toBe(true);
    expect(
      hasNoResults({
        ...zero,
        minesweeper: { ...zero.minesweeper, solved: 1 },
      }),
    ).toBe(false);
    expect(
      hasNoResults({
        ...zero,
        termo: { solved: 0, distribution: [0, 0, 0, 0, 0, 0, 1] },
      }),
    ).toBe(false);
    expect(hasNoResults({ ...zero, termo: { ...zero.termo, solved: 1 } })).toBe(
      false,
    );
  });

  it("T-PLAY-S1541: one of either count is singular", () => {
    for (const [words, one, many] of [
      [copy.fullDays, "Dia Cheio", "Dias Cheios"],
      [copy.perfectDays, "Dia Perfeito", "Dias Perfeitos"],
    ] as const) {
      expect(words.label(1)).toBe(one);
      expect([words.label(0), words.label(2), words.label()]).toEqual([
        many,
        many,
        many,
      ]);
    }
  });
});

const DAYS: readonly CalendarDay[] = [
  { date: "2026-07-29", state: "missed", perfect: false },
  { date: "2026-07-30", state: "late", perfect: false },
  { date: "2026-07-31", state: "onTime", perfect: true },
  { date: "2026-08-01", state: "onTime", perfect: false },
];

describe("the calendar's marks", () => {
  it("T-PLAY-S1500: perfect wins over full, and only an on-time day can be full", () => {
    const marks = marksByDate(DAYS, [
      "2026-07-29",
      "2026-07-30",
      "2026-07-31",
      "2026-08-01",
    ]);
    expect([...marks]).toEqual([
      ["2026-07-31", "perfect"],
      ["2026-08-01", "full"],
    ]);
  });

  it("T-PLAY-S1501: the legend lists only the marks present, full first", () => {
    expect(shownMarks(marksByDate(DAYS, ["2026-08-01"]))).toEqual([
      "full",
      "perfect",
    ]);
    expect(shownMarks(new Map())).toEqual([]);
  });

  it("T-PLAY-S1502: a day is read by its date, state and mark", () => {
    const aria = messages.stats.calendar.dayAria;
    const [missed, late, onTime] = DAYS as [
      CalendarDay,
      CalendarDay,
      CalendarDay,
    ];
    expect(dayAria(missed, undefined)).toBe(
      aria.missed(formatLongDate(missed.date)),
    );
    expect(dayAria(late, undefined)).toBe(aria.late(formatLongDate(late.date)));
    expect(dayAria(onTime, undefined)).toBe(
      aria.onTime(formatLongDate(onTime.date)),
    );
    expect(dayAria(onTime, "perfect")).toBe(
      aria.onTimeMarked(formatLongDate(onTime.date), messages.dayMark.perfect),
    );
  });
});

describe("the medals both clients draw", () => {
  it("T-PLAY-S1503: takes the numeral, ribbon and stripes from the rule", () => {
    for (const { rule } of MEDAL_DEFINITIONS) {
      const art = artOf(rule);
      switch (rule.kind) {
        case "totalWins":
          expect(art.mark).toEqual({
            kind: "numeral",
            text: String(rule.count),
          });
          expect(art.ribbon).toBe(rule.game ?? "app");
          break;
        case "streakReached":
          expect(art.mark).toEqual({
            kind: "numeral",
            text: String(rule.days),
          });
          expect(art.stripes).toHaveLength(1);
          break;
        case "perfectDaysReached":
          expect(art.mark).toEqual({
            kind: "numeral",
            text: String(rule.count),
          });
          expect(art.stripes).toHaveLength(2);
          break;
        case "fullDaysReached":
          expect(art.mark).toEqual({
            kind: "numeral",
            text: String(rule.count),
          });
          expect(art.ribbon).toBe("app");
          break;
        case "termoGuessWins":
          expect(art.mark).toEqual({
            kind: "numeral",
            text: `${String(rule.guesses)}ª`,
          });
          expect(art.ribbon).toBe("termo");
          break;
        case "eachGameWon":
          expect(art.mark).toEqual({
            kind: "games",
            colors: ORIGINAL_GAMES,
          });
          break;
        case "curated":
          expect(art.mark).toEqual({ kind: "star" });
          break;
      }
    }
  });

  it("T-PLAY-S1504: shows the earned ones in catalogue order, each with its own tilt", () => {
    const [first, second] = MEDAL_DEFINITIONS;
    const shown = earnedMedals([second.id, first.id]);
    expect(shown.map((medal) => medal.id)).toEqual([first.id, second.id]);
    expect(shown.map((medal) => medal.tilt)).toEqual([-2.5, 1.5]);
    expect(shown[0]?.art).toEqual(artOf(first.rule));
    expect(earnedMedals([])).toEqual([]);
  });
});
