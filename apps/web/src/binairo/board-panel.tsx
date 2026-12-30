import type { PlayState } from "@miolos/play/binairo/state";
import type { BinairoControls } from "@miolos/play/binairo/use-binairo-controls";
import type { ReactNode } from "react";

import { BoardCard } from "../play/board-card";
import styles from "./binairo-screen.module.css";
import { Controls, ControlsSkeleton } from "./controls";
import { Grid } from "./grid";

const TOTAL_CELLS = 64;

export function BoardPanel({
  state,
  controls,
}: {
  readonly state: PlayState;
  readonly controls: BinairoControls;
}) {
  return (
    <BoardCard
      below={
        <Controls paint={state.paint} onToggleMode={controls.toggleMode} />
      }
    >
      <Grid
        givens={state.givens}
        solution={state.solution}
        entries={state.entries}
        mistakes={state.mistakes}
        violating={state.violating}
        selected={state.selected}
        hintIndex={state.hint.lastIndex}
        spotlight={state.hint.spotlight}
        painting={state.paint.kind !== "cycle"}
        onSelect={controls.selectCell}
        onMove={controls.moveSelection}
        onTap={controls.tapCell}
        onStrokeStart={controls.strokeStart}
        onPaintOver={controls.paintOver}
        onEnterValue={controls.enterValue}
        onClear={controls.clearCell}
      />
    </BoardCard>
  );
}

export function BoardPanelSkeleton({
  overlay,
}: {
  readonly overlay?: ReactNode;
}) {
  return (
    <BoardCard placeholder below={<ControlsSkeleton />} overlay={overlay}>
      <div className={styles.grid}>
        {Array.from({ length: TOTAL_CELLS }, (_unused, index) => (
          <div
            key={index}
            className={`${styles.cell} ${styles.cellSkeleton}`}
          />
        ))}
      </div>
    </BoardCard>
  );
}
