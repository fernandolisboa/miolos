import { describe, expect, it } from "vitest";

import { binairoCellLabel, binairoTone } from "../src/binairo/cell-view";
import { messages } from "../src/i18n";

const copy = messages.games.binairo.play;

describe("how a Binairo cell reads (T-PLAY-S734)", () => {
  it.each([
    ["given", { given: 1, value: null, invalid: true, hinted: true }],
    ["violating", { given: null, value: 1, invalid: true, hinted: true }],
    ["hinted", { given: null, value: 1, invalid: false, hinted: true }],
    ["entered", { given: null, value: 0, invalid: false, hinted: false }],
    ["empty", { given: null, value: null, invalid: false, hinted: false }],
  ] as const)("is %s before any later tone", (tone, cell) => {
    expect(binairoTone(cell)).toBe(tone);
  });

  it("names the row and column, and says given, conflict and wrong", () => {
    const cell = {
      given: null,
      value: 1,
      invalid: false,
      wrong: false,
    } as const;

    expect(binairoCellLabel(10, cell)).toBe(copy.cellAria(2, 3, 1));
    expect(binairoCellLabel(10, { ...cell, invalid: true })).toBe(
      copy.cellInvalidAria(2, 3, 1),
    );
    expect(binairoCellLabel(10, { ...cell, wrong: true })).toBe(
      messages.play.wrongCell(copy.cellAria(2, 3, 1)),
    );
    expect(
      binairoCellLabel(63, {
        given: 0,
        value: null,
        invalid: true,
        wrong: false,
      }),
    ).toBe(copy.cellGivenAria(8, 8, 0));
  });
});
