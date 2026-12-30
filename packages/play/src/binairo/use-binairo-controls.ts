import { useCallback, type Dispatch } from "react";

import type { Press } from "../play/brush";
import { countFilled } from "../play/progress";
import {
  useBinaryGridControls,
  type BinaryGridControls,
} from "../play/use-binary-grid-controls";
import { useSettings } from "../settings/settings";
import {
  useStrokeControls,
  type StrokeControls,
} from "../play/use-stroke-controls";
import type { UndoAction } from "../play/undo";
import type { PlayAction, PlayState } from "./state";

export interface BinairoControls extends StrokeControls, BinaryGridControls {
  readonly tapCell: (index: number, press: Press) => void;
  readonly toggleMode: (value: 0 | 1) => void;
  readonly filled: number;
}

export function useBinairoControls(
  state: PlayState,
  dispatch: Dispatch<PlayAction | UndoAction>,
): BinairoControls {
  const strokes = useStrokeControls(dispatch);
  const filled = countFilled(state.givens, state.entries);
  const grid = useBinaryGridControls(
    state,
    dispatch,
    filled === state.givens.length,
  );
  const first = useSettings().games.binairo.firstValue;

  const tapCell = useCallback(
    (index: number, press: Press) => {
      dispatch({ type: "tap", index, press, first });
    },
    [dispatch, first],
  );

  const toggleMode = useCallback(
    (value: 0 | 1) => {
      dispatch({ type: "set-mode", value });
    },
    [dispatch],
  );

  return { ...strokes, ...grid, tapCell, toggleMode, filled };
}
