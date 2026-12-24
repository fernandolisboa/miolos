import { CLASSIC_LAYOUT } from "@miolos/games/sudoku";
import { describe, expect, it } from "vitest";

import { variantChoice } from "../src/free-play/choice";
import { messages } from "../src/i18n";
import { sudokuCellLabel, sudokuTone } from "../src/sudoku/cell-view";
import { boardHighlights, toneHighlight } from "../src/sudoku/highlights";
import { digitKey } from "../src/sudoku/keypad-view";

const copy = messages.games.sudoku.play;

describe("how a Sudoku cell reads (T-PLAY-S1097)", () => {
  it.each([
    ["violating", { given: true, value: 5, invalid: true, hinted: false }],
    ["violating", { given: false, value: 5, invalid: true, hinted: true }],
    ["hinted", { given: false, value: 5, invalid: false, hinted: true }],
    ["given", { given: true, value: 5, invalid: false, hinted: false }],
    ["entered", { given: false, value: 5, invalid: false, hinted: false }],
    ["empty", { given: false, value: null, invalid: false, hinted: false }],
  ] as const)("is %s before any later tone", (tone, cell) => {
    expect(sudokuTone(cell)).toBe(tone);
  });

  it("names the place, and says given, conflict, notes and wrong", () => {
    const cell = {
      given: false,
      value: 5,
      invalid: false,
      wrong: false,
      notes: [],
      where: "na diagonal",
    } as const;
    const plain = copy.cellAria(2, 2, 5, "na diagonal");

    expect(sudokuCellLabel(10, cell)).toBe(plain);
    expect(sudokuCellLabel(10, { ...cell, wrong: true })).toBe(
      messages.play.wrongCell(plain),
    );
    expect(sudokuCellLabel(10, { ...cell, given: true })).toBe(
      copy.cellGivenAria(2, 2, 5, "na diagonal"),
    );
    expect(sudokuCellLabel(10, { ...cell, given: true, invalid: true })).toBe(
      copy.cellInvalidAria(2, 2, 5, "na diagonal"),
    );
    expect(
      sudokuCellLabel(80, {
        ...cell,
        value: null,
        notes: [1, 4],
        where: undefined,
      }),
    ).toBe(copy.cellNotesAria(copy.cellAria(9, 9, null), [1, 4]));
  });
});

describe("how a Sudoku keypad digit reads (T-PLAY-S1098)", () => {
  const placed = (count: number) =>
    Array.from({ length: 81 }, (_unused, index) => (index < count ? 7 : 0));

  it.each([
    [8, { tally: "open", mark: null, label: copy.keypad.digitAria(7) }],
    [
      9,
      { tally: "complete", mark: "✓", label: copy.keypad.digitCompleteAria(7) },
    ],
    [
      10,
      { tally: "over", mark: "10", label: copy.keypad.digitOverAria(7, 10) },
    ],
  ])("with %i on the board", (count, key) => {
    expect(digitKey(placed(count), 7, false)).toEqual(key);
  });

  it("keeps its tally in Rascunho, where the label says it notes", () => {
    expect(digitKey(placed(9), 7, true)).toEqual({
      tally: "complete",
      mark: "✓",
      label: copy.keypad.noteDigitAria(7),
    });
  });
});

describe("the Variante choice (T-PLAY-S1099)", () => {
  it("names each variant and hands back the one picked", () => {
    const picked: string[] = [];
    const names = { classic: "Clássico", diagonal: "Diagonal" };
    const pick = variantChoice(
      ["classic", "diagonal"] as const,
      names,
      "classic",
      (variant) => picked.push(variant),
    );

    expect(pick).toMatchObject({
      label: messages.freePlay.variant.label,
      selected: "classic",
      options: [
        { key: "classic", label: "Clássico" },
        {
          key: "diagonal",
          label: "Diagonal",
          aria: messages.freePlay.variant.aria("Diagonal"),
        },
      ],
    });
    pick.onSelect("diagonal");
    expect(picked).toEqual(["diagonal"]);
  });
});

describe("which Sudoku cells light up (T-PLAY-S1100)", () => {
  const board = {
    grid: Array.from({ length: 81 }, (_unused, index) =>
      index === 0 || index === 40 ? 7 : 0,
    ),
    layout: CLASSIC_LAYOUT,
    selected: 0,
    locked: null,
    spotlight: [],
    enabled: true,
  } as const;

  it("follows the selection", () => {
    const { highlights, noted } = boardHighlights(board);
    expect(highlights.get(0)).toBe("same-digit");
    expect(highlights.get(40)).toBe("same-digit");
    expect(highlights.get(1)).toBe("unit");
    expect(highlights.get(41)).toBeUndefined();
    expect(noted).toBe(7);
  });

  it("shows only the hint's cells while a hint is lit, whatever the setting", () => {
    for (const enabled of [true, false]) {
      const lit = boardHighlights({ ...board, spotlight: [3, 4], enabled });
      expect([...lit.highlights]).toEqual([
        [3, "unit"],
        [4, "unit"],
      ]);
      expect(lit.noted).toBeNull();
    }
  });

  it("shows nothing with the setting off", () => {
    const { highlights, noted } = boardHighlights({ ...board, enabled: false });
    expect(highlights.size).toBe(0);
    expect(noted).toBeNull();
  });

  it("leaves a violating or hinted cell its own look", () => {
    expect(toneHighlight("violating", "same-digit")).toBeNull();
    expect(toneHighlight("hinted", "unit")).toBeNull();
    expect(toneHighlight("given", "unit")).toBe("unit");
  });
});
