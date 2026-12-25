import type { Game } from "@miolos/core";

export const NATIVE_GAMES = [
  "binairo",
  "sudoku",
  "nonogram",
  "crossword",
  "queens",
  "minesweeper",
] as const satisfies readonly Game[];
