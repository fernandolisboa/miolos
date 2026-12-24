import { beforeEach, describe, expect, it, vi } from "vitest";

import type { Press } from "../src/play/brush";
import { createStrokeTracker } from "../src/play/stroke-tracker";

const to = {
  onTap: vi.fn<(index: number, press: Press) => void>(),
  onStrokeStart: vi.fn<(index: number, press: Press) => void>(),
  onPaintOver: vi.fn<(index: number) => void>(),
  onStrokeEnd: vi.fn<(index: number) => void>(),
};

const at = (x: number, y = 0) => ({ x, y });

function pressed(
  index: number | null,
  extra: { painting?: boolean; straight?: { size: number } } = {},
) {
  const tracker = createStrokeTracker();
  tracker.begin({ index, at: at(0), press: "tap", painting: true, ...extra });
  return tracker;
}

beforeEach(() => {
  vi.clearAllMocks();
});

describe("a stroke is followed without a DOM", () => {
  it("T-PLAY-S731: a press that never leaves its cell is one tap", () => {
    const tracker = pressed(4);
    tracker.enter(4, at(1), to);

    expect(tracker.end(4, to)).toBe("tap");
    expect(to.onTap.mock.calls).toEqual([[4, "tap"]]);
    expect(to.onStrokeStart).not.toHaveBeenCalled();
    expect(to.onStrokeEnd.mock.calls).toEqual([[4]]);
  });

  it("T-PLAY-S731a: leaving the cell starts the stroke on it, then paints each cell entered once", () => {
    const tracker = pressed(3);
    for (const index of [4, 4, null, 5]) {
      tracker.enter(index, at(9), to);
    }

    expect(tracker.end(5, to)).toBe("stroke");
    expect(to.onStrokeStart.mock.calls).toEqual([[3, "tap"]]);
    expect(to.onPaintOver.mock.calls).toEqual([[4], [5]]);
    expect(to.onTap).not.toHaveBeenCalled();
    expect(to.onStrokeEnd.mock.calls).toEqual([[5]]);
  });

  it("T-PLAY-S731b: a press off the cells starts on the first one entered", () => {
    const tracker = pressed(null);
    tracker.enter(3, at(1), to);
    tracker.enter(4, at(2), to);

    expect(tracker.end(null, to)).toBe("stroke");
    expect(to.onStrokeStart.mock.calls).toEqual([[3, "tap"]]);
    expect(to.onPaintOver.mock.calls).toEqual([[4]]);
    expect(to.onStrokeEnd).not.toHaveBeenCalled();
  });

  it("T-PLAY-S731c: a board that does not paint taps or does nothing", () => {
    const tracker = pressed(1, { painting: false });
    tracker.enter(2, at(1), to);

    expect(tracker.end(2, to)).toBeNull();
    expect(to.onTap).not.toHaveBeenCalled();
    expect(to.onStrokeStart).not.toHaveBeenCalled();
  });

  it("T-PLAY-S731d: a straight stroke holds the line of its larger travel and fills what a fast move skips", () => {
    const tracker = pressed(12, { straight: { size: 5 } });
    tracker.enter(18, at(30, 20), to);
    tracker.enter(24, at(60, 50), to);
    tracker.enter(0, at(-60, -50), to);

    expect(tracker.end(0, to)).toBe("stroke");
    expect(to.onPaintOver.mock.calls.flat()).toEqual([13, 14, 13, 12, 11, 10]);
    expect(to.onStrokeEnd.mock.calls).toEqual([[10]]);
  });

  it("T-PLAY-S731e: a cancelled or finished stroke ignores what follows", () => {
    const tracker = pressed(3);
    tracker.cancel();
    tracker.enter(4, at(1), to);
    expect(tracker.end(3, to)).toBeNull();

    tracker.begin({ index: 3, at: at(0), press: "right", painting: true });
    tracker.end(3, to);
    tracker.enter(4, at(1), to);

    expect(to.onTap.mock.calls).toEqual([[3, "right"]]);
    expect(to.onStrokeStart).not.toHaveBeenCalled();
    expect(to.onStrokeEnd.mock.calls).toEqual([[3]]);
  });
});
