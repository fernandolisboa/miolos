import type { DayGameState } from "@miolos/core";
import { describe, expect, it } from "vitest";

import { dailyPhase } from "../src/play/daily-phase";
import type { PlayCore } from "../src/play/types";

const OPEN: PlayCore = {
  date: "2026-12-25",
  timer: { accumulatedMs: 5_000, runningSince: 8_000 },
  status: "playing",
  now: 9_000,
  hydrated: true,
};
const CLOSED: PlayCore = {
  ...OPEN,
  timer: { accumulatedMs: 6_000, runningSince: null },
  status: "solved",
};
const CLAIM: DayGameState = { status: "completed", elapsedMs: 1, hintsUsed: 0 };

describe("dailyPhase", () => {
  it.each([
    ["missing", { ...OPEN, hydrated: false }, CLAIM, true],
    ["waiting", { ...CLOSED, hydrated: false }, CLAIM, false],
    ["board", OPEN, undefined, false],
    ["board", { ...CLOSED, timer: OPEN.timer }, undefined, false],
    ["over", CLOSED, undefined, false],
    ["over", { ...CLOSED, status: "lost" as const }, undefined, false],
    ["over", CLOSED, CLAIM, false],
  ])("T-PLAY-S1324: %s", (kind, state, claim, unavailable) => {
    expect(dailyPhase({ state, claim, unavailable })).toEqual({ kind });
  });

  it("T-PLAY-S1330: a board the account finished elsewhere carries the claim", () => {
    expect(dailyPhase({ state: OPEN, claim: CLAIM })).toEqual({
      kind: "elsewhere",
      claim: CLAIM,
    });
  });
});
