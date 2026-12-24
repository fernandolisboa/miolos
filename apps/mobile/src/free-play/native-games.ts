import type { Game } from "@miolos/core";

export const NATIVE_GAMES = [
  "binairo",
  "sudoku",
  "queens",
] as const satisfies readonly Game[];
