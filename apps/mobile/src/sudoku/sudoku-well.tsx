import { isBoxLayout } from "@miolos/play/free-play/sudoku-layout";
import type { SudokuDigit, SudokuPlayState } from "@miolos/play/sudoku/state";
import type { SudokuInput } from "@miolos/play/sudoku/use-sudoku-input";
import { spacing } from "@miolos/ui/tokens";

import { BoardWell } from "../play/board-well";
import { cellBox } from "./geometry";
import { Keypad, KEYPAD_HEIGHT, KeypadSkeleton } from "./keypad";
import { SudokuBoard, SudokuSkeleton } from "./sudoku-board";

const wellOf = (plain: boolean) => ({
  game: "sudoku" as const,
  belowHeight: spacing[4] + KEYPAD_HEIGHT,
  cellBox: cellBox(plain),
});

export const sudokuPending = (plain: boolean) => ({
  ...wellOf(plain),
  below: <KeypadSkeleton />,
  children: (side: number) => <SudokuSkeleton side={side} plain={plain} />,
});

export function SudokuWell({
  state,
  input,
  solution,
  glowing,
}: {
  readonly state: SudokuPlayState;
  readonly input: SudokuInput;
  readonly solution: readonly SudokuDigit[] | null;
  readonly glowing: boolean;
}) {
  return (
    <BoardWell
      {...wellOf(!isBoxLayout(state.layout))}
      below={<Keypad input={input} state={state} />}
    >
      {(side) => (
        <SudokuBoard
          state={state}
          input={input}
          side={side}
          glowing={glowing}
          solution={solution}
        />
      )}
    </BoardWell>
  );
}
