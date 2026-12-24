import type { Game } from "@miolos/core";

export const NATIVE_GAMES = [
  "binairo",
  "sudoku",
] as const satisfies readonly Game[];
