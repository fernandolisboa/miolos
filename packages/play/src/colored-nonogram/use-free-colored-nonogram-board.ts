import {
  useFreePictureBoard,
  type PictureReadouts,
} from "../free-play/use-free-picture-board";
import { countFilledCells } from "../nonogram/engine";
import { useLineCross } from "../nonogram/line-cross";
import { SOLUTION_MISTAKES, usePlayReducer } from "../play/mistakes";
import { coloredHintExplanation } from "./hint";
import {
  coloredNonogramReducers,
  initColoredNonogramState,
  type ColoredNonogramBoard,
  type ColoredNonogramState,
} from "./state";
import {
  useColoredNonogramControls,
  type ColoredNonogramControls,
} from "./use-colored-nonogram-controls";

export function useFreeColoredNonogramBoard(
  puzzle: ColoredNonogramBoard & { readonly tones: string },
): {
  readonly state: ColoredNonogramState;
  readonly controls: ColoredNonogramControls;
  readonly readouts: PictureReadouts;
} {
  const [state, dispatch] = usePlayReducer(
    useLineCross(coloredNonogramReducers),
    puzzle,
    initColoredNonogramState,
    SOLUTION_MISTAKES,
  );
  const controls = useColoredNonogramControls(state, dispatch);
  const readouts = useFreePictureBoard({
    state,
    controls,
    dispatch,
    explain: coloredHintExplanation(state.clues, state.hint.reason),
    target: countFilledCells(puzzle.solution),
    tones: puzzle.tones,
  });

  return { state, controls, readouts };
}
