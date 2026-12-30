import { useCallback, useEffect, useRef, type Dispatch } from "react";

import { useFreeHintsPerPuzzle } from "../play/free-hints";
import { hintAllowed } from "../play/hint-allowance";
import { countFilled } from "../play/progress";
import { hasDecidedCell } from "../play/reset-board";
import { useBoardEdits, type BoardEdits, type UndoAction } from "../play/undo";
import { useSettings } from "../settings/settings";
import { playableGivens } from "./engine";
import { hasNote } from "./notes";
import type { SudokuDigit, SudokuPlayAction, SudokuPlayState } from "./state";
import { useDigitLock, type DigitLock } from "./use-digit-lock";

export interface SudokuInput {
  readonly selectCell: (index: number) => void;
  readonly moveSelection: (rows: number, columns: number) => void;
  readonly enterDigit: (digit: SudokuDigit) => void;
  readonly toggleNote: (digit: SudokuDigit) => void;
  readonly toggleNoting: () => void;
  readonly clearCell: () => void;
  readonly lock: DigitLock;
  readonly hintReady: boolean;
  readonly revealHint: () => void;
  readonly edits: BoardEdits;
  readonly filled: number;
}

export function useSudokuInput(
  state: SudokuPlayState,
  dispatch: Dispatch<SudokuPlayAction | UndoAction>,
  solution: readonly SudokuDigit[] | null,
): SudokuInput {
  const { cleanNotes } = useSettings().games.sudoku;
  const allowance = useFreeHintsPerPuzzle();

  const stateRef = useRef(state);
  useEffect(() => {
    stateRef.current = state;
  });

  const selectCell = useCallback(
    (index: number) => {
      dispatch({ type: "select", index });
    },
    [dispatch],
  );

  const moveSelection = useCallback(
    (rows: number, columns: number) => {
      dispatch({ type: "move-selection", rows, columns });
    },
    [dispatch],
  );

  const enterDigit = useCallback(
    (digit: SudokuDigit) => {
      dispatch({ type: "enter-digit", digit, cleanNotes });
    },
    [dispatch, cleanNotes],
  );

  const toggleNote = useCallback(
    (digit: SudokuDigit) => {
      dispatch({ type: "toggle-note", digit });
    },
    [dispatch],
  );

  const toggleNoting = useCallback(() => {
    dispatch({ type: "toggle-noting" });
  }, [dispatch]);

  const clearCell = useCallback(() => {
    dispatch({ type: "clear-cell" });
  }, [dispatch]);

  const revealHint = useCallback(() => {
    if (solution !== null && hintAllowed(stateRef.current, allowance)) {
      dispatch({ type: "use-hint", solution, cleanNotes });
    }
  }, [dispatch, solution, allowance, cleanNotes]);

  const filled = countFilled(playableGivens(state.givens), state.entries);

  return {
    selectCell,
    moveSelection,
    enterDigit,
    toggleNote,
    toggleNoting,
    clearCell,
    lock: useDigitLock(state, dispatch, cleanNotes),
    hintReady: solution !== null && hintAllowed(state, allowance),
    revealHint,
    edits: useBoardEdits(
      state,
      dispatch,
      filled === state.givens.length,
      hasDecidedCell(state.entries) || hasNote(state.notes),
    ),
    filled,
  };
}
