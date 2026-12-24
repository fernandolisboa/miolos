import type { DailyNonogramResponse } from "@miolos/core";
import {
  mistakeRecord,
  SOLUTION_MISTAKES,
  usePlayReducer,
} from "@miolos/play/play/mistakes";
import {
  recordHeader,
  type NonogramPlayRecord,
} from "@miolos/play/play/play-record";
import { elapsedMs } from "@miolos/play/play/timer";
import { usePlayLifecycle } from "@miolos/play/play/use-play-lifecycle";
import { useMemo } from "react";

import { useLineCross } from "./line-cross";
import { countFilledCells, filledTarget, submittedCells } from "./engine";
import {
  initNonogramPlayState,
  nonogramReducers,
  type NonogramPlayState,
} from "./state";
import {
  useNonogramControls,
  type NonogramControls,
} from "./use-nonogram-controls";

export interface NonogramPlay extends NonogramControls {
  readonly state: NonogramPlayState;
  readonly elapsed: number;
  readonly filled: number;
  readonly target: number;
}

export function useNonogramPlay(
  daily: DailyNonogramResponse,
  remotelyClaimed = false,
): NonogramPlay {
  const reduce = useLineCross(nonogramReducers);
  const [state, dispatch] = usePlayReducer(
    reduce,
    daily,
    initNonogramPlayState,
    SOLUTION_MISTAKES,
  );
  const controls = useNonogramControls(state, dispatch);

  const { clues } = state;
  const target = useMemo(() => filledTarget(clues), [clues]);

  usePlayLifecycle({
    game: "nonogram",
    state,
    reduce,
    dispatch,
    buildRecord,
    remotelyClaimed,
    persistDeps: [state.entries, state.hint.used, state.mistakes.cells],
  });

  return {
    ...controls,
    state,
    elapsed: elapsedMs(state.timer, state.now),
    filled: countFilledCells(state.entries),
    target,
  };
}

function buildRecord(
  state: NonogramPlayState,
  now: number,
  closed: boolean,
): NonogramPlayRecord {
  const submitted = closed
    ? submittedCells(state.entries, state.size ** 2)
    : null;
  return {
    ...recordHeader(state, now, closed, state.hint.used),
    game: "nonogram",
    size: state.size,
    entries: [...state.entries],
    grid: submitted === null ? undefined : [...submitted],
    mistakes: mistakeRecord(state, closed),
  };
}
