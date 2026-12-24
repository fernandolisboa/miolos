import type { DailyQueensResponse } from "@miolos/core";
import { mistakeRecord } from "@miolos/play/play/mistakes";
import {
  recordHeader,
  type QueensPlayRecord,
} from "@miolos/play/play/play-record";
import { elapsedMs } from "@miolos/play/play/timer";
import { usePlayLifecycle } from "@miolos/play/play/use-play-lifecycle";

import { queensGrid, queensPlayReducer, type QueensPlayState } from "./state";
import { useQueensBoard, type QueensBoardState } from "./use-queens-board";

export interface QueensPlay extends QueensBoardState {
  readonly elapsed: number;
}

export function useQueensPlay(
  daily: DailyQueensResponse,
  remotelyClaimed = false,
): QueensPlay {
  const board = useQueensBoard(daily);
  const { state, dispatch } = board;

  usePlayLifecycle({
    game: "queens",
    state,
    reduce: queensPlayReducer,
    dispatch,
    buildRecord,
    remotelyClaimed,
    persistDeps: [state.entries, state.hint.used, state.mistakes.cells],
  });

  return { ...board, elapsed: elapsedMs(state.timer, state.now) };
}

function buildRecord(
  state: QueensPlayState,
  now: number,
  closed: boolean,
): QueensPlayRecord {
  return {
    ...recordHeader(state, now, closed, state.hint.used),
    game: "queens",
    size: state.size,
    entries: [...state.entries],
    grid: closed ? [...queensGrid(state.entries)] : undefined,
    autoCrossed:
      state.autoCrossed.size === 0
        ? undefined
        : [...state.autoCrossed].map(([cell, by]) => ({ cell, by: [...by] })),
    mistakes: mistakeRecord(state, closed),
  };
}
