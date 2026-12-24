import type { Palette } from "./tokens.ts";

export const inkOnAccent = {
  termo: "paperDesk",
  sudoku: "paperDesk",
  nonogram: "paperCard",
  binairo: "paperDesk",
  crossword: "paperDesk",
  queens: "paperDesk",
  minesweeper: "paperDesk",
} as const satisfies Record<string, "paperDesk" | "paperCard">;

export type Accent = keyof typeof inkOnAccent;

export const accentKey = {
  termo: "accentTermo",
  sudoku: "accentSudoku",
  nonogram: "accentNonogram",
  binairo: "accentBinairo",
  crossword: "accentCrossword",
  queens: "accentQueens",
  minesweeper: "accentMinesweeper",
} as const satisfies Record<Accent, keyof Palette>;
