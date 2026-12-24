import { useCallback, useEffect, useRef } from "react";

import { noteDigits } from "./notes";
import { shownAt, type SudokuDigit, type SudokuPlayState } from "./state";
import type { SudokuInput } from "./use-sudoku-input";

export function useCellWriters(
  state: SudokuPlayState,
  { selectCell, enterDigit, toggleNote, clearCell }: SudokuInput,
): {
  readonly writeDigit: (index: number, digit: SudokuDigit) => void;
  readonly eraseCell: (index: number) => void;
} {
  const stateRef = useRef(state);
  useEffect(() => {
    stateRef.current = state;
  });

  const writeDigit = useCallback(
    (index: number, digit: SudokuDigit) => {
      const current = stateRef.current;
      selectCell(index);
      if (current.noting) {
        if (!noteDigits(current.notes[index] ?? 0).includes(digit)) {
          toggleNote(digit);
        }
      } else if (shownAt(current, index) !== digit) {
        enterDigit(digit);
      }
    },
    [selectCell, toggleNote, enterDigit],
  );

  const eraseCell = useCallback(
    (index: number) => {
      selectCell(index);
      clearCell();
    },
    [selectCell, clearCell],
  );

  return { writeDigit, eraseCell };
}
