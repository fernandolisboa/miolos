import { useEffect, type Dispatch } from "react";

import { countFilledCells } from "../nonogram/engine";
import type { BinaryGridState } from "../play/binary-grid";
import { hintReadout, type HintReadout } from "../play/hint-readout";
import type { ConclusionPicture, LifecycleAction } from "../play/types";
import type { BoardEdits } from "../play/undo";
import type { BinaryGridControls } from "../play/use-binary-grid-controls";

export type SolvedPicture = Omit<ConclusionPicture, "label">;

export interface PictureReadouts {
  readonly filled: number;
  readonly target: number;
  readonly hint: HintReadout & {
    readonly ready: boolean;
    readonly onReveal: () => void;
  };
  readonly edits: BoardEdits;
  readonly picture: SolvedPicture | null;
}

export function useFreePictureBoard({
  state,
  controls,
  dispatch,
  explain,
  target,
  tones,
}: {
  readonly state: BinaryGridState<unknown, number>;
  readonly controls: BinaryGridControls;
  readonly dispatch: Dispatch<LifecycleAction>;
  readonly explain: string | null;
  readonly target: number;
  readonly tones: string | undefined;
}): PictureReadouts {
  useEffect(() => {
    dispatch({ type: "restore", record: undefined, now: Date.now() });
  }, [dispatch]);

  return {
    filled: countFilledCells(state.entries),
    target,
    hint: {
      ...hintReadout(state.hint, explain),
      ready: controls.hintReady,
      onReveal: controls.revealHint,
    },
    edits: controls.edits,
    picture:
      state.status === "solved" && state.solution !== null
        ? {
            size: state.size,
            cells: state.solution.map((mark) => (mark === 0 ? 0 : 1)),
            tones,
          }
        : null,
  };
}
