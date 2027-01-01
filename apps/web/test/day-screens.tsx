import {
  dailyBinairoResponseSchema,
  dailyMinesweeperResponseSchema,
  dailyNonogramResponseSchema,
  dailyQueensResponseSchema,
  dailySudokuResponseSchema,
  dailyTermoResponseSchema,
} from "@miolos/core";
import { generateBinairo } from "@miolos/games/binairo";
import { generateMinesweeperDaily } from "@miolos/games/minesweeper";
import { generateNonogram } from "@miolos/games/nonogram";
import { generateQueens } from "@miolos/games/queens";
import { generateDailySudoku } from "@miolos/games/sudoku";
import type { ReactElement } from "react";

import { ArchiveBinairoScreen } from "../src/archive/binairo-screen";
import { ArchiveCrosswordScreen } from "../src/archive/crossword-screen";
import { ArchiveMinesweeperScreen } from "../src/archive/minesweeper-screen";
import { ArchiveNonogramScreen } from "../src/archive/nonogram-screen";
import { ArchiveQueensScreen } from "../src/archive/queens-screen";
import { ArchiveSudokuScreen } from "../src/archive/sudoku-screen";
import { ArchiveTermoScreen } from "../src/archive/termo-screen";
import { BinairoScreen } from "../src/binairo/binairo-screen";
import { CrosswordScreen } from "../src/crossword/crossword-screen";
import { MinesweeperScreen } from "../src/minesweeper/minesweeper-screen";
import { NonogramScreen } from "../src/nonogram/nonogram-screen";
import { QueensScreen } from "../src/queens/queens-screen";
import { SudokuScreen } from "../src/sudoku/sudoku-screen";
import { TermoScreen } from "../src/termo/termo-screen";
import { SEVEN_DAILY } from "./crossword-seven";

export const DATE = "2026-08-01";
const SEED = 20_260_801;

const binairoPuzzle = generateBinairo({ seed: SEED, weekday: 1 });
const BINAIRO = dailyBinairoResponseSchema.parse({
  game: "binairo",
  date: DATE,
  size: binairoPuzzle.size,
  givens: binairoPuzzle.givens,
});

const sudokuPuzzle = generateDailySudoku({ seed: SEED, weekday: 1 });
const SUDOKU = dailySudokuResponseSchema.parse({
  game: "sudoku",
  date: DATE,
  givens: sudokuPuzzle.givens,
  tier: sudokuPuzzle.tier,
});

const nonogramPuzzle = generateNonogram(SEED, 1);
const NONOGRAM = dailyNonogramResponseSchema.parse({
  game: "nonogram",
  date: DATE,
  size: nonogramPuzzle.size,
  clues: nonogramPuzzle.clues,
});

const queensPuzzle = generateQueens({ seed: SEED, weekday: 1 });
const QUEENS = dailyQueensResponseSchema.parse({
  game: "queens",
  date: DATE,
  size: queensPuzzle.size,
  regions: queensPuzzle.regions,
});

const minefield = generateMinesweeperDaily({ seed: SEED, weekday: 5 });
const MINESWEEPER = dailyMinesweeperResponseSchema.parse({
  game: "minesweeper",
  date: DATE,
  rows: minefield.rows,
  columns: minefield.columns,
  mines: minefield.mines,
  start: minefield.start,
});

const TERMO = dailyTermoResponseSchema.parse({ game: "termo", date: DATE });

export const SCREENS: readonly (readonly [string, () => ReactElement])[] = [
  ["/sudoku", () => <SudokuScreen daily={SUDOKU} />],
  ["/binairo", () => <BinairoScreen daily={BINAIRO} />],
  ["/nonogram", () => <NonogramScreen daily={NONOGRAM} />],
  ["/rainhas", () => <QueensScreen daily={QUEENS} />],
  ["/cruzadinha", () => <CrosswordScreen daily={SEVEN_DAILY} />],
  ["/campo-minado", () => <MinesweeperScreen daily={MINESWEEPER} />],
  ["/termo", () => <TermoScreen daily={TERMO} />],
];

export const ARCHIVED: readonly (readonly [string, () => ReactElement])[] = [
  ["sudoku", () => <ArchiveSudokuScreen daily={SUDOKU} />],
  ["binairo", () => <ArchiveBinairoScreen daily={BINAIRO} />],
  ["nonogram", () => <ArchiveNonogramScreen daily={NONOGRAM} />],
  ["rainhas", () => <ArchiveQueensScreen daily={QUEENS} />],
  ["cruzadinha", () => <ArchiveCrosswordScreen daily={SEVEN_DAILY} />],
  ["campo-minado", () => <ArchiveMinesweeperScreen daily={MINESWEEPER} />],
  ["termo", () => <ArchiveTermoScreen daily={TERMO} />],
];
