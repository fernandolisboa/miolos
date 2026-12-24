import { useCallback, type Dispatch } from "react";

import {
  useNonogramControls,
  type NonogramControls,
} from "../nonogram/use-nonogram-controls";
import type { UndoAction } from "../play/undo";
import type { ColoredNonogramAction, ColoredNonogramState } from "./state";

export interface ColoredNonogramControls extends NonogramControls {
  readonly setTone: (tone: number) => void;
}

export function useColoredNonogramControls(
  state: ColoredNonogramState,
  dispatch: Dispatch<ColoredNonogramAction | UndoAction>,
): ColoredNonogramControls {
  const controls = useNonogramControls(state, dispatch);

  const setTone = useCallback(
    (tone: number) => {
      dispatch({ type: "set-tone", tone });
    },
    [dispatch],
  );

  return { ...controls, setTone };
}
