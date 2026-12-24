import { useCallback, useEffect, useMemo, useRef } from "react";

import { hintReadout, type HintReadout } from "../play/hint-readout";
import { usePlayReducer } from "../play/mistakes";
import { countFilled } from "../play/progress";
import { playableGivens } from "../sudoku/engine";
import { sudokuHintExplanation } from "../sudoku/hint";
import { noteDigits } from "../sudoku/notes";
import {
  initSudokuPlayState,
  shownAt,
  sudokuMistakes,
  sudokuPlayReducer,
  type SudokuDigit,
  type SudokuPlayState,
} from "../sudoku/state";
import { useSudokuInput, type SudokuInput } from "../sudoku/use-sudoku-input";
import { namedHint } from "./sudoku-layout";
import type { FreeSudokuPuzzle } from "./use-free-sudoku";

export function useFreeSudokuBoard(puzzle: FreeSudokuPuzzle): {
  readonly state: SudokuPlayState;
  readonly input: SudokuInput;
  readonly writeDigit: (index: number, digit: SudokuDigit) => void;
  readonly eraseCell: (index: number) => void;
  readonly hint: HintReadout & {
    readonly ready: boolean;
    readonly onReveal: () => void;
  };
  readonly filled: number;
  readonly total: number;
} {
  const mistakeRules = useMemo(
    () => sudokuMistakes(puzzle.solution, puzzle.daily.givens),
    [puzzle],
  );
  const [state, dispatch] = usePlayReducer(
    sudokuPlayReducer,
    puzzle,
    ({ daily, layout }) => initSudokuPlayState(daily, layout),
    mistakeRules,
  );
  const input = useSudokuInput(state, dispatch, puzzle.solution);
  const { selectCell, enterDigit, toggleNote, clearCell } = input;

  const stateRef = useRef(state);
  useEffect(() => {
    stateRef.current = state;
  });

  useEffect(() => {
    dispatch({ type: "restore", record: undefined, now: Date.now() });
  }, [dispatch]);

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

  const { reason, units } = namedHint(state.hint.reason, puzzle.layout);

  return {
    state,
    input,
    writeDigit,
    eraseCell,
    hint: {
      ...hintReadout(state.hint, sudokuHintExplanation(reason, units)),
      ready: input.hintReady,
      onReveal: input.revealHint,
    },
    filled: countFilled(playableGivens(state.givens), state.entries),
    total: state.givens.length,
  };
}
