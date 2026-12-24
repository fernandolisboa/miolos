import { useEffect } from "react";

import {
  useCrosswordBoard,
  type CrosswordBoard,
} from "../crossword/use-crossword-board";
import type { FreeCrosswordPuzzle } from "./use-free-crossword";

export function useFreeCrosswordBoard(
  puzzle: FreeCrosswordPuzzle,
): CrosswordBoard {
  const { dispatch, ...board } = useCrosswordBoard(puzzle.daily);

  useEffect(() => {
    dispatch({ type: "restore", record: undefined, now: Date.now() });
  }, [dispatch]);

  return board;
}
