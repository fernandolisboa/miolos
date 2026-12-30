import { generateColoredNonogram } from "@miolos/games/colored-nonogram";
import { generateNonogram } from "@miolos/games/nonogram";

import { cellInsets, pictureFit, pictureGrid } from "../src/nonogram/geometry";
import {
  coloredRails,
  emptyRails,
  classicRails,
  railSpace,
  railGap,
} from "../src/nonogram/rails";
import { boardSide, CARD_EDGE } from "../src/play/board-well";

// A 360 dp phone: the card has the page's width, the grid what is inside it.
const SIDE = 360 - 32 - CARD_EDGE;

describe("the Nonogram's grid", () => {
  it.each([
    ["Clássico", classicRails(generateNonogram(483, 7).clues)],
    ["Cores", coloredRails(generateColoredNonogram(483, 15).clues)],
  ])(
    "T-MOB-S880 a 15 × 15 %s fills a 360 dp phone with square cells beside its clues",
    (_name, rails) => {
      const space = railSpace(rails);
      const { boxOf, cellAt, columns, rows } = pictureGrid(rails, SIDE);
      expect(columns[15]).toBeCloseTo(SIDE, 0);
      const cell = (SIDE - space.width) / 15;
      expect(cell).toBeGreaterThan(14);
      expect(rows[15]! - rows[0]!).toBeCloseTo(cell * 15, 0);

      for (const index of [0, 14, 112, 210, 224]) {
        const { left, top, right, bottom } = boxOf(index);
        expect(right - left).toBeCloseTo(cell, 0);
        expect(bottom - top).toBeCloseTo(cell, 0);
        expect(cellAt((left + right) / 2, (top + bottom) / 2)).toBe(index);
      }
      // Two neighbours share an edge, so no paper shows between them.
      expect(boxOf(0).right).toBe(boxOf(1).left);
      expect(boxOf(0).bottom).toBe(boxOf(15).top);
    },
  );

  it("T-MOB-S881 finds no cell over the clues or past the last row", () => {
    const rails = emptyRails(5);
    const { cellAt } = pictureGrid(rails, 300);
    const { width, height } = railSpace(rails);
    expect(cellAt(width - 1, height + 10)).toBeNull();
    expect(cellAt(width + 10, height - 1)).toBeNull();
    expect(cellAt(301, height + 10)).toBeNull();
    expect(cellAt(width + 1, height + 1)).toBe(0);
  });

  it("T-MOB-S882 gives each clue its site size, and an empty line the room of its 0", () => {
    const rails = (tone: "r" | null) => {
      const run = (length: number) => ({ length, name: length, tone });
      return {
        size: 5,
        rows: [[run(10), run(1)], [run(3)], [], [], []],
        cols: [[run(1), run(1), run(1)], [], [], [], []],
      };
    };
    const plain = railSpace(rails(null));
    expect(plain.width).toBeCloseTo(3 * 6.6 + 4 + 4);
    expect(plain.height).toBe(3 * 11 + 2 * 2 + 4);
    const chips = railSpace(rails("r"));
    expect(chips.width).toBeCloseTo(3 * 6.6 + 2 * 4 + 2 + 4);
    expect(chips.height).toBe(3 * 13 + 2 * 2 + 4);
    expect(railSpace(emptyRails(5)).width).toBeCloseTo(6.6 + 4);
  });

  it("T-MOB-S883 keeps a cell's drawing clear of the rules around it", () => {
    expect(cellInsets(0, 10)).toEqual({ left: 3, top: 3, right: 0, bottom: 0 });
    expect(cellInsets(55, 10)).toEqual({
      left: 2.5,
      top: 2.5,
      right: 0,
      bottom: 0,
    });
    expect(cellInsets(99, 10)).toEqual({
      left: 1,
      top: 1,
      right: 3,
      bottom: 3,
    });
  });

  it("T-MOB-S884 takes a phone's whole width, however short the screen, and leaves room for the tallest clues", () => {
    const rails = classicRails(generateNonogram(483, 4).clues);
    const { fit } = pictureFit(rails, 10, "classico", 360);
    expect(boardSide({ width: 328, height: 300 }, 75, fit)).toBe(328);
    expect(pictureFit(rails, 10, "cores", 360).fit.overhang).toBe(54);

    const tall = {
      ...emptyRails(15),
      cols: [
        Array.from({ length: 8 }, () => ({ length: 1, name: 1, tone: null })),
      ],
    };
    const space = railSpace(tall);
    const { fit: grown, taller } = pictureFit(tall, 15, "classico", 360);
    expect(taller).toBeCloseTo(space.height - space.width);
    expect(grown.overhang).toBe(taller);
  });

  it("T-MOB-S1727 parts two bare row clues more than chips, and pays for it from a phone's card padding", () => {
    const bare = classicRails(generateNonogram(483, 7).clues).rows[0]!;
    const chips = coloredRails(generateColoredNonogram(483, 15).clues).rows[0]!;
    expect(railGap("row", bare)).toBe(4);
    expect(railGap("column", bare)).toBe(2);
    expect(railGap("row", chips)).toBe(2);

    const rails = emptyRails(15);
    expect(pictureFit(rails, 15, "classico", 390).fit.padding).toBe(6);
    expect(pictureFit(rails, 15, "classico", 768).fit.padding).toBeUndefined();
  });
});
