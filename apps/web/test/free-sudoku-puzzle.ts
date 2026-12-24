import { dailySudokuResponseSchema } from "@miolos/core";
import { generateSudokuVariant } from "@miolos/games/sudoku-variants";
import { FREE_PLAY_DATE } from "@miolos/play/free-play/catalog";
import type { FreeSudokuPuzzle } from "@miolos/play/free-play/use-free-sudoku";
import { solvedDigits } from "@miolos/play/sudoku/engine";

const { seed, tier, givens, layout, solution } = generateSudokuVariant({
  seed: 482,
  weekday: 1,
  variant: "diagonal",
});

export const FREE_SUDOKU: FreeSudokuPuzzle = {
  seed,
  layout,
  solution: solvedDigits(solution)!,
  daily: dailySudokuResponseSchema.parse({
    game: "sudoku",
    date: FREE_PLAY_DATE,
    givens,
    tier,
  }),
};
