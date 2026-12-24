import type { DailySudokuResponse } from "@miolos/core";
import { useFreeHintsPerPuzzle } from "@miolos/play/play/free-hints";
import { hintAllowed } from "@miolos/play/play/hint-allowance";
import { mistakeRecord, usePlayReducer } from "@miolos/play/play/mistakes";
import {
  recordHeader,
  type SudokuPlayRecord,
} from "@miolos/play/play/play-record";
import { countFilled } from "@miolos/play/play/progress";
import { elapsedMs } from "@miolos/play/play/timer";
import type { BoardEdits } from "@miolos/play/play/undo";
import { usePlayLifecycle } from "@miolos/play/play/use-play-lifecycle";
import { useCallback, useEffect, useMemo, useRef } from "react";

import {
  mergedGrid,
  playableGivens,
  solutionDigits,
  solvedDigits,
} from "./engine";
import {
  initSudokuPlayState,
  sudokuMistakes,
  sudokuPlayReducer,
  type SudokuDigit,
  type SudokuPlayState,
} from "./state";
import { hasNote } from "./notes";
import type { DigitLock } from "./use-digit-lock";
import { useSudokuInput } from "./use-sudoku-input";

export interface SudokuPlay {
  readonly state: SudokuPlayState;
  readonly solution: readonly SudokuDigit[] | null;

  readonly elapsed: number;

  readonly filled: number;

  readonly hintReady: boolean;
  readonly selectCell: (index: number) => void;

  readonly moveSelection: (rows: number, columns: number) => void;

  readonly enterDigit: (digit: SudokuDigit) => void;
  readonly toggleNote: (digit: SudokuDigit) => void;
  readonly toggleNoting: () => void;
  readonly clearCell: () => void;
  readonly lock: DigitLock;
  readonly revealHint: () => void;
  readonly edits: BoardEdits;
}

export function useSudokuPlay(
  daily: DailySudokuResponse,
  remotelyClaimed = false,
): SudokuPlay {
  const solution = useMemo(() => solutionDigits(daily.givens), [daily.givens]);
  const rules = useMemo(
    () => sudokuMistakes(solution, daily.givens),
    [solution, daily.givens],
  );
  const [state, dispatch] = usePlayReducer(
    sudokuPlayReducer,
    daily,
    initSudokuPlayState,
    rules,
  );
  const allowance = useFreeHintsPerPuzzle();

  const stateRef = useRef(state);
  useEffect(() => {
    stateRef.current = state;
  });

  const { givens, entries, notes, timer } = state;
  const hintsUsed = state.hint.used;
  const elapsed = elapsedMs(timer, state.now);

  const playable = useMemo(() => playableGivens(givens), [givens]);
  const filled = countFilled(playable, entries);

  usePlayLifecycle({
    game: "sudoku",
    state,
    reduce: sudokuPlayReducer,
    dispatch,
    buildRecord,
    remotelyClaimed,

    persistDeps: [givens, entries, notes, hintsUsed, state.mistakes.cells],
  });

  const {
    cleanNotes,
    selectCell,
    moveSelection,
    enterDigit,
    toggleNote,
    toggleNoting,
    clearCell,
    lock,
    edits,
  } = useSudokuInput(state, dispatch);

  const revealHint = useCallback(() => {
    if (solution !== null && hintAllowed(stateRef.current, allowance)) {
      dispatch({ type: "use-hint", solution, cleanNotes });
    }
  }, [dispatch, solution, allowance, cleanNotes]);

  return {
    state,
    solution,
    elapsed,
    filled,
    hintReady: solution !== null && hintAllowed(state, allowance),
    selectCell,
    moveSelection,
    enterDigit,
    toggleNote,
    toggleNoting,
    clearCell,
    lock,
    revealHint,
    edits,
  };
}

function buildRecord(
  state: SudokuPlayState,
  now: number,
  closed: boolean,
): SudokuPlayRecord {
  const solved = closed
    ? solvedDigits(mergedGrid(state.givens, state.entries))
    : null;
  return {
    ...recordHeader(state, now, closed, state.hint.used),
    game: "sudoku",
    entries: [...state.entries],
    notes: !closed && hasNote(state.notes) ? [...state.notes] : undefined,
    grid: solved === null ? undefined : [...solved],
    mistakes: mistakeRecord(state, closed),
  };
}
