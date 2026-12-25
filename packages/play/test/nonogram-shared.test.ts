import { describe, expect, it } from "vitest";

import { coloredCellLabel } from "../src/colored-nonogram/cell-view";
import { nonogramCellLabel } from "../src/nonogram/cell-view";
import { tonesFit } from "../src/play/picture-path";

describe("a Nonogram cell on any platform", () => {
  it("T-PLAY-S1190: a cell is named by its place, its mark and its error", () => {
    expect([
      nonogramCellLabel(0, 10, { value: null, wrong: false }),
      nonogramCellLabel(11, 10, { value: 0, wrong: false }),
      nonogramCellLabel(99, 10, { value: 1, wrong: true }),
    ]).toEqual([
      "linha 1, coluna 1: vazia",
      "linha 2, coluna 2: marcada",
      "linha 10, coluna 10: preenchida, não bate com a solução",
    ]);
  });

  it("T-PLAY-S1191: in Cores a painted cell is named by its colour", () => {
    const palette = ["y", "g"] as const;
    expect([
      coloredCellLabel(0, 5, { palette, value: null, wrong: false }),
      coloredCellLabel(6, 5, { palette, value: 0, wrong: false }),
      coloredCellLabel(24, 5, { palette, value: 2, wrong: true }),
    ]).toEqual([
      "linha 1, coluna 1: vazia",
      "linha 2, coluna 2: marcada",
      "linha 5, coluna 5: verde, não bate com a solução",
    ]);
  });
});

describe("a picture's tones", () => {
  it.each([
    ["cover every filled cell", "r.g.", true],
    ["miss a filled cell", "r...", false],
    ["paint an empty cell", "rrg.", false],
    ["come from another size", "r.g", false],
  ])("T-PLAY-S1192: tones that %s", (_name, tones, fit) => {
    expect(tonesFit(tones, [1, 0, 1, 0])).toBe(fit);
  });
});
