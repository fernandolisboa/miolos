import type { MinesweeperState } from "@miolos/games/minesweeper";

import { minesweeperMessages } from "./messages";

export type CellView =
  "hidden" | "flag" | "question" | "mine" | "hit" | "wrongFlag" | number;

export function cellView(game: MinesweeperState, index: number): CellView {
  const { field, open, marks, status, hit } = game;
  if (open[index]) {
    return field?.counts[index] ?? 0;
  }
  const mark = marks[index] ?? null;
  if (status === "lost" && field !== null) {
    if (index === hit) {
      return "hit";
    }
    if (field.mines[index] && mark !== "flag") {
      return "mine";
    }
    if (!field.mines[index] && mark === "flag") {
      return "wrongFlag";
    }
  }
  return mark ?? "hidden";
}

export function minesweeperCellLabel(
  row: number,
  column: number,
  view: CellView,
): string {
  const { cell, cellAria } = minesweeperMessages;
  if (typeof view === "number") {
    return cellAria(row, column, view === 0 ? cell.empty : cell.count(view));
  }
  return cellAria(row, column, cell[view]);
}

export function transposed(
  index: number,
  rows: number,
  columns: number,
): number {
  return (index % columns) * rows + Math.floor(index / columns);
}
