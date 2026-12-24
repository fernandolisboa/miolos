import type { Game } from "@miolos/core";

export const NATIVE_GAMES = [
  "binairo",
  "sudoku",
  "crossword",
  "queens",
] as const satisfies readonly Game[];
