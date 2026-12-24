import type { SudokuGrid } from "@miolos/games/sudoku";

import { messages } from "../i18n";
import { digitTally, placedCount, type DigitTally } from "./engine";
import type { SudokuDigit } from "./state";

const copy = messages.games.sudoku.play.keypad;

export interface DigitKey {
  readonly tally: DigitTally;
  readonly mark: string | null;
  readonly label: string;
}

export function digitKey(
  grid: SudokuGrid,
  digit: SudokuDigit,
  noting: boolean,
): DigitKey {
  const count = placedCount(grid, digit);
  const tally = digitTally(count);
  return {
    tally,
    mark: tally === "open" ? null : tally === "complete" ? "✓" : String(count),
    label: noting ? copy.noteDigitAria(digit) : digitAria(digit, tally, count),
  };
}

function digitAria(
  digit: SudokuDigit,
  tally: DigitTally,
  count: number,
): string {
  switch (tally) {
    case "open":
      return copy.digitAria(digit);
    case "complete":
      return copy.digitCompleteAria(digit);
    case "over":
      return copy.digitOverAria(digit, count);
  }
}
