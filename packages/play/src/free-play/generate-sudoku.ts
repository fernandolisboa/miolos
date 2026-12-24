import {
  SudokuGenerationError,
  type SudokuVariant,
  type SudokuVariantPuzzle,
} from "@miolos/games/sudoku";
import { generateSudokuVariant } from "@miolos/games/sudoku-variants";
import type { Weekday } from "@miolos/games";

export function generateFreeSudoku({
  seeds,
  weekday,
  variant,
}: {
  readonly seeds: readonly number[];
  readonly weekday: Weekday;
  readonly variant: SudokuVariant;
}): SudokuVariantPuzzle {
  let failure = new Error("generateFreeSudoku needs a seed");
  for (const seed of seeds) {
    try {
      return generateSudokuVariant({ seed, weekday, variant });
    } catch (error) {
      if (!(error instanceof SudokuGenerationError)) {
        throw error;
      }
      failure = error;
    }
  }
  throw failure;
}
