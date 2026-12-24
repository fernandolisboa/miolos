import { useEffect } from "react";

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
import { usePlayReducer } from "../play/mistakes";
import { countFilled } from "../play/progress";
import type { FreeBinairoPuzzle } from "./use-free-binairo";

export function useFreeBinairoBoard(puzzle: FreeBinairoPuzzle): {
  readonly state: PlayState;
  readonly controls: BinairoControls;
  readonly filled: number;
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

  return { state, controls, filled: countFilled(state.givens, state.entries) };
}
