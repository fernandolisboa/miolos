import { hintAllowed } from "@miolos/play/play/hint-allowance";
import {
  freshCore,
  hydratedAt,
  restoredFrom,
  timed,
} from "@miolos/play/play/play-core";
import { describe, expect, it } from "vitest";

const RUNNING = {
  ...freshCore("2026-10-22"),
  timer: { accumulatedMs: 1000, runningSince: 5000 },
};

describe("the PlayCore lifecycle lives once, in play-core (T-WEB-S1004)", () => {
  it("freshCore is a stopped, playing, unhydrated clock for the date", () => {
    expect(freshCore("2026-10-22")).toEqual({
      date: "2026-10-22",
      timer: { accumulatedMs: 0, runningSince: null },
      status: "playing",
      now: 0,
      hydrated: false,
    });
  });

  it("hydratedAt changes only now and hydrated", () => {
    expect(hydratedAt(RUNNING, 9000)).toEqual({
      ...RUNNING,
      now: 9000,
      hydrated: true,
    });
  });

  it("restoredFrom stops the clock at the record's elapsed time", () => {
    expect(
      restoredFrom(RUNNING, { elapsedMs: 42_000, concluded: true }, 9000),
    ).toEqual({
      ...RUNNING,
      timer: { accumulatedMs: 42_000, runningSince: null },
      now: 9000,
      hydrated: true,
    });
  });

  it("timed pauses, resumes and ticks, and stamps now", () => {
    const paused = timed(RUNNING, { type: "pause", now: 7000 });
    expect(paused.timer).toEqual({ accumulatedMs: 3000, runningSince: null });
    expect(paused.now).toBe(7000);

    const resumed = timed(paused, { type: "resume", now: 8000 });
    expect(resumed.timer).toEqual({ accumulatedMs: 3000, runningSince: 8000 });

    const ticked = timed(resumed, { type: "tick", now: 8500 });
    expect(ticked.timer).toBe(resumed.timer);
    expect(ticked.now).toBe(8500);
  });

  it("hintAllowed refuses a null allowance, a spent allowance and a closed board", () => {
    const playing = { status: "playing", hint: { used: 1 } } as const;
    expect(hintAllowed(playing, 3)).toBe(true);
    expect(hintAllowed(playing, null)).toBe(false);
    expect(hintAllowed({ ...playing, hint: { used: 3 } }, 3)).toBe(false);
    expect(hintAllowed({ ...playing, status: "solved" }, 3)).toBe(false);
    expect(hintAllowed({ ...playing, status: "lost" }, 3)).toBe(false);
  });
});

describe("resume with a floor, another tab's clock (T-WEB-S2655)", () => {
  const resumed = (runningSince: number | null, floorMs: number) =>
    timed(
      { ...RUNNING, timer: { accumulatedMs: 1_000, runningSince } },
      { type: "resume", now: 7_000, floorMs },
    ).timer;

  it("raises a paused clock and starts it", () => {
    expect(resumed(null, 9_000)).toEqual({
      accumulatedMs: 9_000,
      runningSince: 7_000,
    });
  });

  it("raises a running clock that is behind", () => {
    expect(resumed(5_000, 9_000)).toEqual({
      accumulatedMs: 9_000,
      runningSince: 7_000,
    });
  });

  it("leaves a running clock that is ahead as it was", () => {
    expect(resumed(5_000, 2_000)).toEqual({
      accumulatedMs: 1_000,
      runningSince: 5_000,
    });
  });
});
