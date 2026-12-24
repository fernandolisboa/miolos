import type { CSSProperties } from "react";

import type { Game } from "@miolos/core";
import { inkOnAccent } from "@miolos/ui/ink-on-accent";

export const ACCENTS: Readonly<Record<Game, string>> = {
  termo: "var(--accent-termo)",
  sudoku: "var(--accent-sudoku)",
  nonogram: "var(--accent-nonogram)",
  binairo: "var(--accent-binairo)",
  crossword: "var(--accent-crossword)",
  queens: "var(--accent-queens)",
  minesweeper: "var(--accent-minesweeper)",
};

const INKS_ON_ACCENT = inkOnAccent satisfies Record<
  Game,
  "paperDesk" | "paperCard"
>;

export function accentVars(game: Game): CSSProperties {
  const paper = INKS_ON_ACCENT[game] === "paperCard" ? "card" : "desk";
  return {
    "--accent": ACCENTS[game],
    "--ink-on-accent": `var(--paper-${paper})`,
  };
}
