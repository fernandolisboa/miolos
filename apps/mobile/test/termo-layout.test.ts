import type { TermoVariant } from "@miolos/games/termo";

import { boardSide } from "../src/play/board-well";
import {
  cardGrid,
  finishedGrid,
  TERMO_LAYOUT,
  tilePoints,
} from "../src/termo/layout";

const inWell = (variant: TermoVariant, width: number, height: number) =>
  cardGrid(variant, boardSide({ width, height }, 0, TERMO_LAYOUT[variant].fit));

describe("the Termo boards' sizes", () => {
  it.each([
    ["classico", 358, 500, 64.8, 34],
    ["classico", 328, 338, 49.3, 29.46],
    ["dueto", 358, 500, 31, 18.8],
    ["dueto", 328, 296, 28, 17.22],
    ["quarteto", 358, 572, 27.7, 16.67],
    ["quarteto", 328, 505, 24, 14.71],
  ] as const)(
    "T-MOB-S1060 %s in a %i by %i well has tiles of %f and letters of %f",
    (variant, width, height, tile, letter) => {
      const grid = inWell(variant, width, height);
      expect(Math.abs(grid.tile - tile)).toBeLessThan(0.06);
      expect(grid.fontSize).toBeCloseTo(letter, 1);
    },
  );

  it.each([
    ["classico", 360, 280.54],
    ["dueto", 560, 326.65],
    ["quarteto", 560, 280.275],
  ] as const)(
    "T-MOB-S1061 %s's card stops at %i wide and never goes under %f",
    (variant, widest, narrowest) => {
      const { fit } = TERMO_LAYOUT[variant];
      const side = (width: number, height: number) =>
        boardSide({ width, height }, 0, fit);
      expect(side(2000, 2000)).toBe(widest);
      expect(side(2000, 10)).toBeCloseTo(narrowest);
    },
  );

  it("T-MOB-S1062 the finished boards are 200 wide, or 224 for two across", () => {
    const one = finishedGrid("classico");
    expect(one).toMatchObject({ across: 1, tileGap: 3, fontSize: 21 });
    expect(5 * one.tile + 4 * 3).toBeCloseTo(200);
    for (const variant of ["dueto", "quarteto"] as const) {
      const two = finishedGrid(variant);
      expect(two).toMatchObject({
        across: 2,
        tileGap: 3,
        rowGap: 8,
        columnGap: 8,
        fontSize: 14,
      });
      expect(10 * two.tile + 8 * 3 + 8).toBeCloseTo(224);
    }
  });

  it("T-MOB-S1063 a tile's point is where it lies among all the boards", () => {
    const grid = {
      across: 2,
      tile: 20,
      tileGap: 2,
      rowGap: 6,
      columnGap: 10,
      fontSize: 14,
    };
    const points = tilePoints(grid, 4, 9);
    expect(points).toHaveLength(180);
    expect(points[0]).toEqual({ x: 0, y: 0 });
    expect(points[7]).toEqual({ x: 44, y: 22 });
    expect(points[45]).toEqual({ x: 118, y: 0 });
    expect(points[2 * 45]).toEqual({ x: 0, y: 202 });
    expect(points[179]).toEqual({ x: 206, y: 378 });
  });
});
