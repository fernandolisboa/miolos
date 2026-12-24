import { LEVEL_WEEKDAYS } from "@miolos/play/free-play/catalog";
import { generateFreeSudoku } from "@miolos/play/free-play/generate-sudoku";
import type { FreeSudokuDeps } from "@miolos/play/free-play/use-free-sudoku";

import { SudokuFreeScreen } from "../free-play/sudoku-free-screen";

const { medio, dificil } = LEVEL_WEEKDAYS;
const OPEN_ON_LEVE = [0, 40, 80];

// Médio is the site's board for this seed, Leve is one step from the end and
// Difícil never comes. .maestro names their cells by number.
export const PARTIDA_SUDOKU = {
  pickSeed: () => 482,
  generate: ({ seeds, weekday, variant }) => {
    if (weekday === dificil) {
      return new Promise(() => undefined);
    }
    const puzzle = generateFreeSudoku({ seeds, weekday: medio, variant });
    return weekday === medio
      ? puzzle
      : {
          ...puzzle,
          givens: puzzle.solution.map((digit, at) =>
            OPEN_ON_LEVE.includes(at) ? 0 : digit,
          ),
        };
  },
} satisfies FreeSudokuDeps;

export function PartidaSudoku() {
  return <SudokuFreeScreen deps={PARTIDA_SUDOKU} />;
}
