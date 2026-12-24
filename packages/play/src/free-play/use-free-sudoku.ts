"use client";

import type { DailySudokuResponse } from "@miolos/core";
import { dailySudokuResponseSchema, sudokuDigitSchema } from "@miolos/core";
import type { SudokuLayout, SudokuVariant } from "@miolos/games/sudoku";
import { assertSudokuLayout } from "@miolos/games/sudoku-variants";
import { z } from "zod";

import type { SudokuDigit } from "../sudoku/state";
import { FREE_PLAY_DATE, LEVEL_WEEKDAYS, type FreePlayLevel } from "./catalog";
import { generateFreeSudoku } from "./generate-sudoku";
import {
  useFreeGeneration,
  type FreeGame,
  type FreeGeneration,
  type FreeGenerationDeps,
} from "./use-free-generation";

const SEED_ATTEMPTS = 3;

const solutionSchema = z.array(sudokuDigitSchema).length(81);

const layoutSchema = z
  .strictObject({
    regions: z.array(z.number()).readonly(),
    extraUnits: z.array(z.array(z.number()).readonly()).readonly(),
  })
  .readonly()
  .refine((layout) => {
    try {
      assertSudokuLayout(layout);
      return true;
    } catch {
      return false;
    }
  });

export interface FreeSudokuInput {
  readonly level: FreePlayLevel;
  readonly variant: SudokuVariant;
}

export interface FreeSudokuPuzzle {
  readonly seed: number;
  readonly daily: DailySudokuResponse;
  readonly layout: SudokuLayout;
  readonly solution: readonly SudokuDigit[];
}

export type FreeSudokuDeps = FreeGenerationDeps<typeof generateFreeSudoku>;

const FREE_SUDOKU: FreeGame<
  typeof generateFreeSudoku,
  FreeSudokuPuzzle,
  FreeSudokuInput
> = {
  generate: generateFreeSudoku,
  build: async (generate, draw, { level, variant }) => {
    const puzzle = await generate({
      seeds: Array.from({ length: SEED_ATTEMPTS }, draw),
      weekday: LEVEL_WEEKDAYS[level],
      variant,
    });
    const daily = dailySudokuResponseSchema.parse({
      game: "sudoku",
      date: FREE_PLAY_DATE,
      givens: puzzle.givens,
      tier: puzzle.tier,
    });
    const solution = solutionSchema.parse(puzzle.solution);
    const layout = layoutSchema.parse(puzzle.layout);

    return { seed: puzzle.seed, daily, layout, solution };
  },
};

export function useFreeSudoku(
  input: FreeSudokuInput,
  deps?: FreeSudokuDeps,
): FreeGeneration<FreeSudokuPuzzle> {
  return useFreeGeneration(input, FREE_SUDOKU, deps);
}
