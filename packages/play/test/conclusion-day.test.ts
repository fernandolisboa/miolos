import type { Game } from "@miolos/core";
import { describe, expect, it } from "vitest";

import { messages, playRoutes } from "../src/i18n";
import {
  chipValue,
  endedEntry,
  nextPendingDaily,
  playedOutcome,
} from "../src/play/conclusion-day";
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

  it("T-PLAY-S1401: the ended game's chip: a time, a loss, or a win with no time", () => {
    expect(endedEntry(undefined, 512_000)).toEqual(entry("completed", 512_000));
    expect(endedEntry(outcome("lost"), 512_000)).toEqual(entry("played"));
    expect(endedEntry(outcome("result"), 512_000)).toEqual(entry("completed"));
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
});
