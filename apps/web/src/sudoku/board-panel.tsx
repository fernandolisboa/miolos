import { mergedGrid } from "@miolos/play/sudoku/engine";
import type { SudokuPlayState } from "@miolos/play/sudoku/state";
import type { SudokuInput } from "@miolos/play/sudoku/use-sudoku-input";
import type { ComponentProps } from "react";

import { BoardCard } from "../play/board-card";
import { Board } from "./board";
import { Keypad } from "./keypad";

export function BoardPanel({
  state,
  input,
  solution,
  look,
}: {
  readonly state: SudokuPlayState;
  readonly input: SudokuInput;
  readonly solution: ComponentProps<typeof Board>["solution"];
  readonly look?: ComponentProps<typeof Board>["look"];
}) {
  return (
    <BoardCard
      below={
        <Keypad
          lock={input.lock}
          grid={mergedGrid(state.givens, state.entries)}
          noting={state.noting}
          onToggleNoting={input.toggleNoting}
        />
      }
    >
      <Board
        layout={state.layout}
        look={look}
        givens={state.givens}
        solution={solution}
        entries={state.entries}
        mistakes={state.mistakes}
        notes={state.notes}
        selected={state.selected}
        locked={input.lock.locked}
        violating={state.violating}
        hintIndex={state.hint.lastIndex}
        spotlight={state.hint.spotlight}
        onSelect={input.selectCell}
        onMove={input.moveSelection}
        onDigit={input.enterDigit}
        onNote={input.toggleNote}
        onToggleNoting={input.toggleNoting}
        onClear={input.clearCell}
        onTapCell={input.lock.tapCell}
      />
    </BoardCard>
  );
}
