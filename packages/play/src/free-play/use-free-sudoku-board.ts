import { useEffect, useMemo } from "react";

import { hintReadout, type HintReadout } from "../play/hint-readout";
import { usePlayReducer } from "../play/mistakes";
import { countFilled } from "../play/progress";
import { playableGivens } from "../sudoku/engine";
import { sudokuHintExplanation } from "../sudoku/hint";
import {
  initSudokuPlayState,
  sudokuMistakes,
  sudokuPlayReducer,
  type SudokuPlayState,
} from "../sudoku/state";
import { useSudokuInput, type SudokuInput } from "../sudoku/use-sudoku-input";
import { namedHint } from "./sudoku-layout";
import type { FreeSudokuPuzzle } from "./use-free-sudoku";

export function useFreeSudokuBoard(puzzle: FreeSudokuPuzzle): {
  readonly state: SudokuPlayState;
  readonly input: SudokuInput;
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

  useEffect(() => {
    dispatch({ type: "restore", record: undefined, now: Date.now() });
  }, [dispatch]);

  const { reason, units } = namedHint(state.hint.reason, puzzle.layout);

  return {
    state,
    input,
    hint: {
      ...hintReadout(state.hint, sudokuHintExplanation(reason, units)),
      ready: input.hintReady,
      onReveal: input.revealHint,
    },
    filled: countFilled(playableGivens(state.givens), state.entries),
    total: state.givens.length,
  };
}
