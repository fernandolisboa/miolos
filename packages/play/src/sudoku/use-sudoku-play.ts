import type { DailySudokuResponse } from "@miolos/core";
import { useMemo } from "react";

import { mistakeRecord, usePlayReducer } from "../play/mistakes";
import { recordHeader, type SudokuPlayRecord } from "../play/play-record";
import { elapsedMs } from "../play/timer";
import { usePlayLifecycle } from "../play/use-play-lifecycle";
import { mergedGrid, solutionDigits, solvedDigits } from "./engine";
import {
  initSudokuPlayState,
  sudokuMistakes,
  sudokuPlayReducer,
  type SudokuDigit,
  type SudokuPlayState,
} from "./state";
import { hasNote } from "./notes";
import { useSudokuInput, type SudokuInput } from "./use-sudoku-input";

export interface SudokuPlay extends SudokuInput {
  readonly state: SudokuPlayState;
  readonly solution: readonly SudokuDigit[] | null;
  readonly elapsed: number;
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
  const input = useSudokuInput(state, dispatch, solution);

  const { givens, entries, notes, timer } = state;
  const hintsUsed = state.hint.used;
  const elapsed = elapsedMs(timer, state.now);

  usePlayLifecycle({
    game: "sudoku",
    state,
    reduce: sudokuPlayReducer,
    dispatch,
    buildRecord,
    remotelyClaimed,

    persistDeps: [givens, entries, notes, hintsUsed, state.mistakes.cells],
  });

  return { ...input, state, solution, elapsed };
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
