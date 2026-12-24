import { describe, expect, it } from "vitest";

import { ENDING_SPREAD_MS, waveDelays } from "../src/play/ending";

const SQUARE = [
  { x: 0, y: 0 },
  { x: 40, y: 0 },
  { x: 0, y: 40 },
  { x: 40, y: 40 },
];

describe("the glow spreads from the origin (T-PLAY-S732)", () => {
  it("reaches the farthest cell at the end of the spread, and equals together", () => {
    expect(waveDelays(SQUARE, { x: 0, y: 0 })).toEqual([
      0,
      495,
      495,
      ENDING_SPREAD_MS,
    ]);
  });

  it("starts from the middle of the cells when there is no origin", () => {
    expect(waveDelays([...SQUARE, { x: 20, y: 20 }], null)).toEqual([
      700, 700, 700, 700, 0,
    ]);
  });

  it("delays nothing on a board of one cell, or none", () => {
    expect(waveDelays([{ x: 7, y: 7 }], null)).toEqual([0]);
    expect(waveDelays([], null)).toEqual([]);
  });
});
