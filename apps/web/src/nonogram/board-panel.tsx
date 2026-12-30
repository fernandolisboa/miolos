import type { NonogramPlayState } from "@miolos/play/nonogram/state";
import type { NonogramControls } from "@miolos/play/nonogram/use-nonogram-controls";

import { BoardCard } from "../play/board-card";
import { Board } from "./board";
import { Controls } from "./controls";

export function BoardPanel({
  state,
  controls,
}: {
  readonly state: NonogramPlayState;
  readonly controls: NonogramControls;
}) {
  return (
    <BoardCard
      below={<Controls brush={state.brush} onSetBrush={controls.setBrush} />}
    >
      <Board
        size={state.size}
        clues={state.clues}
        solution={state.solution}
        entries={state.entries}
        mistakes={state.mistakes}
        selected={state.selected}
        hintIndex={state.hint.lastIndex}
        spotlight={state.hint.spotlight}
        onSelect={controls.selectCell}
        onMove={controls.moveSelection}
        onMarkCell={controls.markCell}
        onStrokeStart={controls.strokeStart}
        onEnterValue={controls.enterValue}
        onClear={controls.clearCell}
        onPaintOver={controls.paintOver}
      />
    </BoardCard>
  );
}
