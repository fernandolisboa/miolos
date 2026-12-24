import { useEffect } from "react";

import { binairoHintExplanation } from "../binairo/hint";
import {
  BINAIRO_MISTAKES,
  initPlayState,
  playReducer,
  type PlayState,
} from "../binairo/state";
import {
  useBinairoControls,
  type BinairoControls,
} from "../binairo/use-binairo-controls";
import { hintReadout, type HintReadout } from "../play/hint-readout";
import { usePlayReducer } from "../play/mistakes";
import { countFilled } from "../play/progress";
import type { FreeBinairoPuzzle } from "./use-free-binairo";

export function useFreeBinairoBoard(puzzle: FreeBinairoPuzzle): {
  readonly state: PlayState;
  readonly controls: BinairoControls;
  readonly hint: HintReadout & {
    readonly ready: boolean;
    readonly onReveal: () => void;
  };
  readonly filled: number;
  readonly total: number;
} {
  const [state, dispatch] = usePlayReducer(
    playReducer,
    puzzle,
    ({ daily, solution }) => initPlayState(daily, solution),
    BINAIRO_MISTAKES,
  );
  const controls = useBinairoControls(state, dispatch);

  useEffect(() => {
    dispatch({ type: "restore", record: undefined, now: Date.now() });
  }, [dispatch]);

  return {
    state,
    controls,
    hint: {
      ...hintReadout(state.hint, binairoHintExplanation(state.hint.reason)),
      ready: controls.hintReady,
      onReveal: controls.revealHint,
    },
    filled: countFilled(state.givens, state.entries),
    total: state.givens.length,
  };
}
