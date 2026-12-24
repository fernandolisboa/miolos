import fc from "fast-check";
import { describe, expect, it } from "vitest";

import {
  CLASSIC_GEOMETRY,
  COLUMN_UNITS,
  EXTRA_UNITS,
  REGION_UNITS,
  ROW_UNITS,
  geometryOf,
} from "../../src/sudoku/board";
import { DIAGONAL_LAYOUT } from "../../src/sudoku-variants/index";
import {
  generateDailySudoku,
  nextSudokuStep,
  type SudokuGrid,
  type SudokuStep,
  type SudokuUnit,
  type Weekday,
} from "../../src/sudoku/index";
import { propertyRuns } from "../property-runs";
import {
  EMPTY_GRID,
  FULL_GRID,
  TECHNIQUE_FIXTURES,
  TWO_SOLUTION_GRID,
} from "./fixtures";
import { PINNED_VARIANTS } from "./variant-fixtures";

const { units: UNITS, peers: PEERS } = CLASSIC_GEOMETRY;
const FC_SEED = 220_022;
const seedArb = fc.integer({ min: 0, max: 0xffffffff });
const weekdayArb = fc.constantFrom<Weekday>(1, 2, 3, 4, 5, 6, 7);
const maskArb = fc.array(fc.boolean(), { minLength: 81, maxLength: 81 });

function givensOf(technique: string): SudokuGrid {
  const fixture = TECHNIQUE_FIXTURES.find((f) => f.technique === technique);
  if (fixture === undefined) {
    throw new Error(`no ${technique} fixture`);
  }
  return fixture.givens;
}

function firstStall(givens: SudokuGrid): SudokuGrid {
  const grid = [...givens];
  let step = nextSudokuStep(grid);
  while (step !== null && step.after === null) {
    grid[step.index] = step.digit;
    step = nextSudokuStep(grid);
  }
  return grid;
}

function digitsOf(row: string): SudokuGrid {
  return [...row].map(Number);
}

function candidates(grid: SudokuGrid, index: number): readonly number[] {
  if (grid[index] !== 0) {
    return [];
  }
  const seen = new Set(PEERS[index]!.map((peer) => grid[peer]));
  return [1, 2, 3, 4, 5, 6, 7, 8, 9].filter((digit) => !seen.has(digit));
}

function isNakedSingle(grid: SudokuGrid, index: number): boolean {
  return candidates(grid, index).length === 1;
}

function hiddenSinglesIn(grid: SudokuGrid, unit: readonly number[]): number[] {
  return [1, 2, 3, 4, 5, 6, 7, 8, 9].flatMap((digit) => {
    const homes = unit.filter((i) => candidates(grid, i).includes(digit));
    return homes.length === 1 ? [digit] : [];
  });
}

function unitCells(unit: SudokuUnit): readonly number[] {
  const offset = {
    row: ROW_UNITS,
    column: COLUMN_UNITS,
    box: REGION_UNITS,
    diagonal: EXTRA_UNITS,
  }[unit.kind];
  return UNITS[offset + unit.index]!;
}

function anyPlainSingle(grid: SudokuGrid): boolean {
  return (
    grid.some((_, i) => isNakedSingle(grid, i)) ||
    UNITS.some((unit) => hiddenSinglesIn(grid, unit).length > 0)
  );
}

function expectHonest(grid: SudokuGrid, step: SudokuStep): void {
  expect(grid[step.index]).toBe(0);
  if (step.after !== null) {
    expect(anyPlainSingle(grid)).toBe(false);
  } else if (step.technique === "nakedSingle") {
    expect(candidates(grid, step.index)).toEqual([step.digit]);
    expect(grid.findIndex((_, i) => isNakedSingle(grid, i))).toBe(step.index);
  } else {
    expect(grid.some((_, i) => isNakedSingle(grid, i))).toBe(false);
    expect(step.unit).not.toBeNull();
    const unit = unitCells(step.unit!);
    expect(unit).toContain(step.index);
    expect(hiddenSinglesIn(grid, unit)).toContain(step.digit);
    expect(candidates(grid, step.index)).toContain(step.digit);
  }
  expect(step.cells).toEqual(
    step.unit === null ? PEERS[step.index] : unitCells(step.unit),
  );
}

describe("nextSudokuStep", () => {
  it("names the first naked single in reading order", () => {
    const grid = FULL_GRID.map((v, i) =>
      i === 0 || i === 13 || i === 26 ? 0 : v,
    );

    expect(nextSudokuStep(grid)).toEqual({
      index: 0,
      digit: 7,
      technique: "nakedSingle",
      unit: null,
      cells: PEERS[0],
      after: null,
    });
  });

  it("names a hidden single with its unit when no naked single exists", () => {
    const grid = givensOf("xWingCols");

    expect(nextSudokuStep(grid)).toEqual({
      index: 67,
      digit: 5,
      technique: "hiddenSingle",
      unit: { kind: "row", index: 7 },
      cells: UNITS[7],
      after: null,
    });
  });

  it.each([
    {
      board: "the pointing fixture's stall",
      grid: firstStall(givensOf("pointing")),
      step: { index: 56, digit: 4, technique: "nakedSingle", unit: null },
      after: "pointing",
    },
    {
      board: "the hiddenPair fixture's stall",
      grid: firstStall(givensOf("hiddenPair")),
      step: {
        index: 24,
        digit: 7,
        technique: "hiddenSingle",
        unit: { kind: "column", index: 6 },
      },
      after: "hiddenPair",
    },
    {
      board: "the xWingRows fixture's stall",
      grid: firstStall(givensOf("xWingRows")),
      step: { index: 11, digit: 6, technique: "nakedSingle", unit: null },
      after: "xWingRows",
    },
    {
      board: "a stall whose last elimination is a claiming",
      grid: digitsOf(
        "000200078002070963760038000000400380010002046070000009001053004027000000006020000",
      ),
      step: { index: 36, digit: 3, technique: "nakedSingle", unit: null },
      after: "nakedPair",
    },
    {
      board: "a stall with a naked pair before a hidden pair",
      grid: digitsOf(
        "800900003390040700006010900000000000475000200000007004500100002600258000003009510",
      ),
      step: { index: 11, digit: 1, technique: "nakedSingle", unit: null },
      after: "nakedPair",
    },
  ])(
    "names $after, the hardest and first-seen elimination, on $board",
    ({ grid, step, after }) => {
      const found = nextSudokuStep(grid);

      expect(found).toMatchObject({ ...step, after });
      expect(anyPlainSingle(grid)).toBe(false);
    },
  );

  it("returns null on a full grid and on boards the ladder cannot move", () => {
    expect(nextSudokuStep(FULL_GRID)).toBeNull();
    expect(nextSudokuStep(TWO_SOLUTION_GRID)).toBeNull();
    expect(nextSudokuStep(EMPTY_GRID)).toBeNull();
  });

  it("gives the same step for the same board", () => {
    const grid = givensOf("hiddenPair");

    expect(nextSudokuStep(grid)).toEqual(nextSudokuStep(grid));
  });

  it("rejects malformed grids", () => {
    expect(() => nextSudokuStep(new Array<number>(80).fill(0))).toThrow(
      TypeError,
    );
  });

  it("places the solution's digit by a technique that really applies, on every tier", () => {
    fc.assert(
      fc.property(seedArb, weekdayArb, maskArb, (seed, weekday, mask) => {
        const puzzle = generateDailySudoku({ seed, weekday });
        const partial = puzzle.givens.map((given, i) =>
          mask[i]! ? puzzle.solution[i]! : given,
        );
        for (const grid of [puzzle.givens, partial]) {
          const step = nextSudokuStep(grid);
          expect(step === null).toBe(!grid.includes(0));
          if (step !== null) {
            expect(step.digit).toBe(puzzle.solution[step.index]);
            expectHonest(grid, step);
          }
        }
      }),
      { seed: FC_SEED, numRuns: propertyRuns(100) },
    );
  }, 285_000);
});

describe("nextSudokuStep under a variant layout (ADR-0130)", () => {
  it.each([
    ["diagonal", DIAGONAL_LAYOUT, "diagonal"],
    [
      "irregular",
      { regions: PINNED_VARIANTS.irregular.regions, extraUnits: [] },
      "box",
    ],
  ] as const)(
    "walks the pinned %s puzzle to its solution, naming the layout's units",
    (variant, layout, kind) => {
      const { givens, solution } = PINNED_VARIANTS[variant];
      const geometry = geometryOf(layout);
      const offset = {
        row: ROW_UNITS,
        column: COLUMN_UNITS,
        box: REGION_UNITS,
        diagonal: EXTRA_UNITS,
      };
      const grid = [...givens];
      const kinds = new Set<string>();
      for (let step = nextSudokuStep(grid, layout); step !== null;) {
        expect(step.digit).toBe(solution[step.index]);
        expect(step.cells).toEqual(
          step.unit === null
            ? geometry.peers[step.index]
            : geometry.units[offset[step.unit.kind] + step.unit.index],
        );
        kinds.add(step.unit?.kind ?? "naked");
        grid[step.index] = step.digit;
        step = nextSudokuStep(grid, layout);
      }
      expect(grid).toEqual(solution);
      expect(kinds).toContain(kind);
    },
  );
});

describe("nextSudokuStep on a board with a wrong digit", () => {
  it("still answers with the first step the ladder finds, right or not", () => {
    const wrongAt48 = digitsOf(
      "007000560000002080080500001020001900500000610078103000000000090009010035800200000",
    );
    expect(nextSudokuStep(wrongAt48)).toEqual({
      index: 0,
      digit: 1,
      technique: "hiddenSingle",
      unit: { kind: "column", index: 0 },
      cells: [0, 9, 18, 27, 36, 45, 54, 63, 72],
      after: "pointing",
    });
  });
});
