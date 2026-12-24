import type { BinaryGridState } from "@miolos/play/play/binary-grid";
import type { Press } from "@miolos/play/play/brush";
import type { Editable, UndoAction } from "@miolos/play/play/undo";
import {
  useBinaryGridControls,
  type BinaryGridControls,
} from "@miolos/play/play/use-binary-grid-controls";
import {
  useStrokeControls,
  type StrokeControls,
} from "@miolos/play/play/use-stroke-controls";
import { useCallback, type Dispatch } from "react";

import type { NonogramBrush, NonogramPlayAction } from "./state";

export interface NonogramControls extends BinaryGridControls, StrokeControls {
  readonly setBrush: (brush: NonogramBrush) => void;
  readonly markCell: (index: number, press: Press) => void;
}

export function useNonogramControls(
  state: BinaryGridState<unknown, number> & Editable,
  dispatch: Dispatch<NonogramPlayAction | UndoAction>,
): NonogramControls {
  const controls = useBinaryGridControls(state, dispatch);
  const strokes = useStrokeControls(dispatch);

  const setBrush = useCallback(
    (brush: NonogramBrush) => {
      dispatch({ type: "set-brush", brush });
    },
    [dispatch],
  );

  const markCell = useCallback(
    (index: number, press: Press) => {
      dispatch({ type: "mark-cell", index, press });
    },
    [dispatch],
  );

  return { ...controls, ...strokes, setBrush, markCell };
}
