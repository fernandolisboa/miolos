import { generateColoredNonogram } from "@miolos/games/colored-nonogram";
import { describe, expect, it } from "vitest";

import {
  bodyOf,
  boardFloor,
  decl,
  pixels,
  stylesheet,
  token,
} from "./css-source";

const COLORED = stylesheet("src/colored-nonogram/colored-board.module.css");
const NONOGRAM_SHEET = stylesheet("src/nonogram/nonogram-board.module.css");
const SHARED_MOBILE = bodyOf(
  stylesheet("src/play/screen.module.css"),
  "@media (max-width: 768px)",
);

const DIGIT = 6.609375;
const MEASURED_OVERHANG = { 5: 32.4, 10: 52.2, 15: 40.8 } as const;
const SEEDS = Array.from({ length: 300 }, (_unused, seed) => seed);

function pair(value: string | undefined): readonly [number, number] {
  const [block = "", inline = block] = (value ?? "").split(/\s+/);
  return [pixels(block), pixels(inline)];
}

const [CHIP_PAD_BLOCK, CHIP_PAD_INLINE] = pair(
  decl(bodyOf(COLORED, ".chip"), "padding"),
);
const CHIP_FONT = pixels(decl(bodyOf(COLORED, ".chip"), "font-size"));
const CHIP_HEIGHT = CHIP_FONT + 2 * CHIP_PAD_BLOCK;
const chipWidth = (length: number) =>
  String(length).length * DIGIT + 2 * CHIP_PAD_INLINE;

const ROW_GAP = pixels(decl(bodyOf(NONOGRAM_SHEET, ".clueCol"), "row-gap"));
const COL_RAIL_PAD = pixels(
  decl(bodyOf(NONOGRAM_SHEET, ".clueCol"), "padding-block-end"),
);
const COLUMN_GAP = pixels(decl(bodyOf(COLORED, ".pageColored"), "--clue-gap"));
const ROW_RAIL_PAD = pixels(
  decl(bodyOf(NONOGRAM_SHEET, ".clueRow"), "padding-inline-end"),
);

function rails(size: number) {
  const puzzles = SEEDS.map((seed) => generateColoredNonogram(seed, size));
  const tall = (runs: readonly unknown[]) => {
    const n = Math.max(1, runs.length);
    return n * CHIP_HEIGHT + (n - 1) * ROW_GAP + COL_RAIL_PAD;
  };
  const wide = (runs: readonly { readonly length: number }[]) =>
    (runs.length === 0
      ? chipWidth(0)
      : runs.reduce((sum, run) => sum + chipWidth(run.length), 0)) +
    (Math.max(1, runs.length) - 1) * COLUMN_GAP +
    ROW_RAIL_PAD;
  return {
    overhang: Math.max(
      ...puzzles.map(
        ({ clues }) =>
          Math.max(...clues.cols.map(tall)) - Math.max(...clues.rows.map(wide)),
      ),
    ),
    rowRail: Math.max(...puzzles.flatMap(({ clues }) => clues.rows.map(wide))),
    longestColumnRun: Math.max(
      ...puzzles.flatMap(({ clues }) =>
        clues.cols.flatMap((runs) => runs.map((run) => run.length)),
      ),
    ),
    controls: Math.max(...puzzles.map(({ clues }) => clues.palette.length + 1)),
  };
}

const TOGGLE_CHROME =
  2 * token("--space-1") +
  2 *
    pixels(
      decl(bodyOf(NONOGRAM_SHEET, ".brushToggle"), "border")?.split(" ")[0],
    );

describe("the coloured board fits: overhang, chips and palette at the 280px floor (T-WEB-S879)", () => {
  for (const size of [5, 10, 15] as const) {
    it(`size ${String(size)}: --board-overhang covers the tallest column rail over the widest row rail`, () => {
      const declared = pixels(
        decl(
          bodyOf(COLORED, `.pageColored.overhang${String(size)}`),
          "--board-overhang",
        ),
      );
      const { overhang } = rails(size);
      expect(overhang).toBeCloseTo(MEASURED_OVERHANG[size], 1);
      expect(declared).toBeGreaterThanOrEqual(overhang);
      expect(declared - overhang).toBeLessThan(3);
    });
  }

  it("keeps a one-digit column chip inside a 15×15 cell at the floor", () => {
    const { rowRail, longestColumnRun } = rails(15);
    const padding = pixels(decl(bodyOf(SHARED_MOBILE, ".gridCard"), "padding"));
    const cell = (boardFloor() - 2 * padding - 2 - rowRail) / 15;
    expect(longestColumnRun).toBeLessThan(10);
    expect(cell).toBeGreaterThanOrEqual(chipWidth(9));
  });

  it("draws palette segments 36×48 at every width, and the widest palette fits the floor", () => {
    const dense = bodyOf(COLORED, ".dense > button");
    expect([decl(dense, "width"), decl(dense, "height")]).toEqual([
      "36px",
      "48px",
    ]);

    const controls = Math.max(
      ...[5, 10, 15].map((size) => rails(size).controls),
    );
    expect(controls).toBeLessThanOrEqual(6);
    expect(
      controls * 36 + (controls - 1) * token("--space-1") + TOGGLE_CHROME,
    ).toBeLessThanOrEqual(boardFloor());
  });
});

const PHONE = bodyOf(NONOGRAM_SHEET, "@media (max-width: 480px)");

describe("bare row clues stand apart, and a phone's 15×15 loses no cell to them (T-WEB-S2583)", () => {
  const bareGap = pixels(
    decl(bodyOf(NONOGRAM_SHEET, ".clueRow"), "column-gap")?.match(
      /^var\(--clue-gap, (\d+px)\)$/,
    )?.[1],
  );
  const returned =
    2 *
    (pixels(
      decl(bodyOf(SHARED_MOBILE, ".gridCard"), "padding")?.match(
        /^var\(--grid-card-pad, (\d+px)\)$/,
      )?.[1],
    ) -
      pixels(decl(bodyOf(PHONE, ".pageNonogram"), "--grid-card-pad")));

  it("parts two bare numbers by twice the 2px chips keep", () => {
    expect(bareGap).toBe(4);
    expect(COLUMN_GAP).toBe(2);
  });

  it("returns in card padding what the longest rails gained", () => {
    // Clássico's 15×15 rows hold at most 4 runs; Cores' hold at most 7 (ADR-0132).
    const classic = (4 - 1) * (bareGap - 2);
    const chips = 7 * 2 * (CHIP_PAD_INLINE - 1.5);
    expect(Math.max(classic, chips)).toBeLessThanOrEqual(returned);
  });
});
