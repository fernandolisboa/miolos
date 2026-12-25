import { filledTarget } from "../nonogram/engine";
import { nonogramHintExplanation } from "../nonogram/hint";
import { useLineCross } from "../nonogram/line-cross";
import {
  initNonogramPlayState,
  nonogramReducers,
  type NonogramPlayState,
} from "../nonogram/state";
import {
  useNonogramControls,
  type NonogramControls,
} from "../nonogram/use-nonogram-controls";
import { SOLUTION_MISTAKES, usePlayReducer } from "../play/mistakes";
import type { FreeNonogramPuzzle } from "./use-free-nonogram";
import {
  useFreePictureBoard,
  type PictureReadouts,
} from "./use-free-picture-board";

export function useFreeNonogramBoard({ daily, tones }: FreeNonogramPuzzle): {
  readonly state: NonogramPlayState;
  readonly controls: NonogramControls;
  readonly readouts: PictureReadouts;
} {
  const [state, dispatch] = usePlayReducer(
    useLineCross(nonogramReducers),
    daily,
    initNonogramPlayState,
    SOLUTION_MISTAKES,
  );
  const controls = useNonogramControls(state, dispatch);
  const readouts = useFreePictureBoard({
    state,
    controls,
    dispatch,
    explain: nonogramHintExplanation(state.size, state.hint.reason),
    target: filledTarget(state.clues),
    tones,
  });

  return { state, controls, readouts };
}
