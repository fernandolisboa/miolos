import {
  SudokuGenerationError,
  sudokuCriteriaForWeekday,
} from "@miolos/games/sudoku";
import { generateSudokuVariant } from "@miolos/games/sudoku-variants";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { generateFreeSudoku } from "../src/free-play/generate-sudoku";

vi.mock("@miolos/games/sudoku-variants", { spy: true });

const engine = vi.mocked(generateSudokuVariant);
const PLAIN = { weekday: 1, variant: "classic" } as const;
const exhausted = new SudokuGenerationError(1, sudokuCriteriaForWeekday(1), 1);

beforeEach(() => {
  engine.mockReset();
});

const seedsTried = () => engine.mock.calls.map(([{ seed }]) => seed);

describe("free Sudoku goes through its seeds (T-PLAY-S738)", () => {
  it("returns the first seed's puzzle and tries no other", () => {
    expect(generateFreeSudoku({ seeds: [7, 8, 9], ...PLAIN }).seed).toBe(7);
    expect(seedsTried()).toEqual([7]);
  });

  it("moves to the next seed when the engine gives one up", () => {
    engine
      .mockImplementationOnce(() => {
        throw exhausted;
      })
      .mockImplementationOnce(() => {
        throw exhausted;
      });

    expect(generateFreeSudoku({ seeds: [7, 8, 9], ...PLAIN }).seed).toBe(9);
    expect(seedsTried()).toEqual([7, 8, 9]);
  });

  it("throws the engine's error after the last seed", () => {
    engine.mockImplementation(() => {
      throw exhausted;
    });

    expect(() => generateFreeSudoku({ seeds: [7, 8, 9], ...PLAIN })).toThrow(
      exhausted,
    );
    expect(seedsTried()).toEqual([7, 8, 9]);
  });

  it("does not retry any other error", () => {
    engine.mockImplementation(() => {
      throw new RangeError("a bug");
    });

    expect(() => generateFreeSudoku({ seeds: [7, 8, 9], ...PLAIN })).toThrow(
      RangeError,
    );
    expect(seedsTried()).toEqual([7]);
  });
});
