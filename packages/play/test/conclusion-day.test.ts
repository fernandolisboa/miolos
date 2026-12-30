import { recordFor, type Game } from "@miolos/core";
import { describe, expect, it } from "vitest";

import { messages, playRoutes } from "../src/i18n";
import {
  chipValue,
  DAY_CHIP_ROWS,
  dayEntries,
  endedEntry,
  nextPendingDaily,
  playedOutcome,
} from "../src/play/conclusion-day";
import { DAY_GAMES } from "../src/play/day-games";
import type { DayEntry } from "../src/play/day-state";
import type { ConclusionCopy, ConclusionOutcome } from "../src/play/types";

const outcome = (state: "result" | "lost"): ConclusionOutcome => ({
  state,
  label: "label",
  detail: "detail",
  aria: "aria",
});

const entry = (status: DayEntry["status"], elapsedMs?: number): DayEntry => ({
  status,
  elapsedMs,
});

describe("the conclusion's day", () => {
  it("T-PLAY-S1400: the played outcome is the copy's, only for a played day", () => {
    const copy = { played: outcome("lost") } as ConclusionCopy;
    expect(playedOutcome(copy, true)).toBe(copy.played);
    expect(playedOutcome(copy, false)).toBeUndefined();
  });

  it("T-PLAY-S1401: the ended game's chip: a time, a loss, or a win with its count", () => {
    expect(endedEntry(undefined, 512_000)).toEqual(entry("completed", 512_000));
    expect(endedEntry(outcome("lost"), 512_000)).toEqual(entry("played"));
    expect(endedEntry(outcome("result"), 512_000)).toEqual({
      ...entry("completed"),
      result: "detail",
    });
  });

  it("T-PLAY-S1402: next is the first daily still pending, and none when all are done", () => {
    const done = new Set<Game>(["termo"]);
    const next = nextPendingDaily((game) =>
      entry(done.has(game) ? "completed" : "pending"),
    );
    expect(next?.game).not.toBe("termo");
    expect(next?.route).toBe(playRoutes[next!.game]);
    expect(nextPendingDaily(() => entry("played"))).toBeUndefined();
  });

  it("T-PLAY-S1403: a chip shows the time, done, played or missing", () => {
    const { dayCard } = messages.conclusion;
    expect(chipValue(entry("completed", 512_000))).toBe("08:32");
    expect(chipValue(entry("completed"))).toBe(dayCard.done);
    expect(chipValue(entry("played"))).toBe(dayCard.played);
    expect(chipValue(entry("pending"))).toBe(dayCard.missing);
  });

  it("T-PLAY-S1680: a chip shows a won Termo's count, ahead of done", () => {
    expect(chipValue({ ...entry("completed"), result: "1/6" })).toBe("1/6");
  });

  it("T-PLAY-S1681: the server's count fills a won Termo that has none, the ended one included", () => {
    const day = recordFor(DAY_GAMES, () => entry("completed"));
    const count = (
      over: Partial<Parameters<typeof dayEntries>[0]>,
      game: Game = "termo",
    ) => dayEntries({ day, termoGuesses: 3, ...over })(game).result;

    expect(count({})).toBe("3/6");
    expect(count({}, "sudoku")).toBeUndefined();
    expect(count({ termoGuesses: null })).toBeUndefined();
    const ended = (termo: DayEntry) => ({
      ended: { game: "termo", entry: termo } as const,
    });
    expect(count(ended(entry("completed")))).toBe("3/6");
    expect(count(ended({ ...entry("completed"), result: "2/6" }))).toBe("2/6");
    expect(count(ended(entry("played")))).toBeUndefined();

    const local = {
      ...day,
      termo: { ...entry("completed"), result: "2/6" },
    };
    expect(count({ day: local })).toBe("3/6");
    expect(count({ day: local, termoGuesses: null })).toBe("2/6");
  });

  it("T-PLAY-S1682: the ended game's entry stands in for the day's", () => {
    const day = recordFor(DAY_GAMES, () => entry("pending"));
    const entryOf = dayEntries({
      day,
      ended: { game: "sudoku", entry: entry("completed", 512_000) },
      termoGuesses: null,
    });
    expect(entryOf("sudoku")).toEqual(entry("completed", 512_000));
    expect(entryOf("binairo")).toBe(day.binairo);
  });

  it("T-PLAY-S1683: the chips are the day's games in rows of 2, 3 and 2", () => {
    expect(DAY_CHIP_ROWS.map((row) => row.length)).toEqual([2, 3, 2]);
    expect(DAY_CHIP_ROWS.flat()).toEqual(DAY_GAMES);
  });
});
