import type { SudokuLayout } from "@miolos/games/sudoku";
import { sudokuLayoutMarks } from "@miolos/play/free-play/sudoku-layout";

import type { BoardLook } from "../sudoku/board";
import styles from "./sudoku-look.module.css";

const PLAIN_GRID = styles.formas ?? "";

export const PLAIN_LOOK: BoardLook = {
  plainGrid: PLAIN_GRID,
  cells: [],
  where: [],
};

export function sudokuLook(layout: SudokuLayout): BoardLook | undefined {
  const marks = sudokuLayoutMarks(layout);
  if (marks === undefined) {
    return undefined;
  }
  const cells = marks.cells.map((cell) =>
    [
      cell.edgeRight ? styles.edgeRight : undefined,
      cell.edgeBottom ? styles.edgeBottom : undefined,
      cell.diagonalMain ? styles.diagonalMain : undefined,
      cell.diagonalAnti ? styles.diagonalAnti : undefined,
    ]
      .filter(Boolean)
      .join(" "),
  );
  const where = marks.cells.map((cell) => cell.where);
  return marks.boxes
    ? { cells, where }
    : { plainGrid: PLAIN_GRID, cells, where };
}
