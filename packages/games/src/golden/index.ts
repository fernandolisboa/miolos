import { generateBinairo } from "../binairo/index";
import { generateColoredNonogram } from "../colored-nonogram/index";
import { generateCrossword } from "../crossword/index";
import {
  generateMinesweeperDaily,
  MINESWEEPER_LEVELS,
  newMinesweeperGame,
  openMinesweeperCell,
} from "../minesweeper/index";
import { generateNonogram } from "../nonogram/index";
import { generateQueens } from "../queens/index";
import { generateDailySudoku } from "../sudoku/index";
import { generateSudokuVariant } from "../sudoku-variants/index";
import { drawFreeTermoWords } from "../termo-free/index";
import { isValidGuess, normalizeWord } from "../termo/index";
import { digest } from "./digest";

export interface GoldenCheck {
  readonly name: string;
  readonly run: () => string;
  readonly expected: string;
}

function check(
  name: string,
  expected: string,
  make: () => unknown,
): GoldenCheck {
  return { name, expected, run: () => digest(make()) };
}

// Composed and decomposed spellings, so NFD and \p{Mn} both have work to do.
const WORDS = [
  "AÇÃO",
  "árvore",
  "Épico",
  "ca\u0301lice",
  "PIÃO",
  "vovô",
  "tênue",
  "xyzzy",
];

function freeMinesweeper(level: keyof typeof MINESWEEPER_LEVELS, seed: number) {
  const size = MINESWEEPER_LEVELS[level];
  const middle = Math.floor((size.rows * size.columns) / 2);
  return openMinesweeperCell(newMinesweeperGame(size, seed), middle);
}

export const goldenChecks: readonly GoldenCheck[] = [
  check("sudoku/weekday-1/seed-0", "7a971fba5663b2cc", () =>
    generateDailySudoku({ seed: 0, weekday: 1 }),
  ),
  check("sudoku/weekday-1/seed-1", "155dceefafc8a349", () =>
    generateDailySudoku({ seed: 1, weekday: 1 }),
  ),
  check("sudoku/weekday-7/seed-0", "08c1b396b8aece1c", () =>
    generateDailySudoku({ seed: 0, weekday: 7 }),
  ),
  check("sudoku/weekday-7/seed-3", "5e843ffc1fce0962", () =>
    generateDailySudoku({ seed: 3, weekday: 7 }),
  ),
  check("sudoku-diagonal/weekday-1/seed-9", "6daf448fbd9e3a39", () =>
    generateSudokuVariant({ seed: 9, weekday: 1, variant: "diagonal" }),
  ),
  check("sudoku-diagonal/weekday-7/seed-2", "e9e9e83bbe2d2155", () =>
    generateSudokuVariant({ seed: 2, weekday: 7, variant: "diagonal" }),
  ),
  check("sudoku-irregular/weekday-1/seed-9", "a4f50aef3d3eef75", () =>
    generateSudokuVariant({ seed: 9, weekday: 1, variant: "irregular" }),
  ),
  check("sudoku-irregular/weekday-7/seed-9", "d4c8dacd310c358b", () =>
    generateSudokuVariant({ seed: 9, weekday: 7, variant: "irregular" }),
  ),
  check("binairo/weekday-1/seed-20261013", "cbbd499bfbdb74d1", () =>
    generateBinairo({ seed: 20_261_013, weekday: 1 }),
  ),
  check("binairo/weekday-7/seed-20261015", "4b913c083d477886", () =>
    generateBinairo({ seed: 20_261_015, weekday: 7 }),
  ),
  check("nonogram/weekday-1/seed-0", "4d19a19cdda8689e", () =>
    generateNonogram(0, 1),
  ),
  check("nonogram/weekday-1/seed-297", "781d5b04675e58f2", () =>
    generateNonogram(297, 1),
  ),
  check("nonogram/weekday-7/seed-0", "d8253a6dfb7da6e3", () =>
    generateNonogram(0, 7),
  ),
  check("nonogram/weekday-7/seed-297", "f9fc9fde5d09d954", () =>
    generateNonogram(297, 7),
  ),
  check("colored-nonogram/size-10/seed-297", "21d5f12c6b2043ea", () =>
    generateColoredNonogram(297, 10),
  ),
  check("colored-nonogram/size-15/seed-297", "0bf54d6f5f03a251", () =>
    generateColoredNonogram(297, 15),
  ),
  check("crossword-7/seed-0", "cb0d2c8fe1d7316d", () =>
    generateCrossword(0, 7),
  ),
  check("crossword-7/seed-42", "c7f2a1e912a5752f", () =>
    generateCrossword(42, 7),
  ),
  check("queens/weekday-1/seed-297", "a481cf50105bd8ea", () =>
    generateQueens({ seed: 297, weekday: 1 }),
  ),
  check("queens/weekday-7/seed-297", "7575d71dbadf3877", () =>
    generateQueens({ seed: 297, weekday: 7 }),
  ),
  check("minesweeper-daily/weekday-1/seed-20261019", "8bfbd252e9e27650", () =>
    generateMinesweeperDaily({ seed: 20_261_019, weekday: 1 }),
  ),
  check("minesweeper-daily/weekday-7/seed-20261025", "e3794f03ac68e361", () =>
    generateMinesweeperDaily({ seed: 20_261_025, weekday: 7 }),
  ),
  check("minesweeper-free/beginner/seed-297", "7fbd398084f84d06", () =>
    freeMinesweeper("beginner", 297),
  ),
  check("minesweeper-free/expert/seed-297", "3fc3ffab9dc7b3ad", () =>
    freeMinesweeper("expert", 297),
  ),
  check("termo-free/seed-297/count-4", "e419aaa927178f7f", () =>
    drawFreeTermoWords(297, 4),
  ),
  check("termo/normalise", "d62c2e438c15bc5d", () =>
    WORDS.map((word) => [normalizeWord(word), isValidGuess(word)]),
  ),
];
