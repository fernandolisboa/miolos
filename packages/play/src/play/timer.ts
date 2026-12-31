import type { LifecycleAction } from "./types";

export interface TimerState {
  readonly accumulatedMs: number;

  readonly runningSince: number | null;
}

export type TimerAction = Extract<
  LifecycleAction,
  { readonly type: "tick" | "pause" | "resume" }
>;

export function elapsedMs(timer: TimerState, now: number): number {
  return (
    timer.accumulatedMs +
    (timer.runningSince === null ? 0 : now - timer.runningSince)
  );
}

export function applyTimerAction(
  timer: TimerState,
  action: TimerAction,
): TimerState {
  switch (action.type) {
    case "tick":
      return timer;

    case "pause":
      if (timer.runningSince === null) {
        return timer;
      }
      return {
        accumulatedMs: elapsedMs(timer, action.now),
        runningSince: null,
      };

    case "resume": {
      const elapsed = elapsedMs(timer, action.now);
      const floor = action.floorMs ?? 0;
      if (timer.runningSince !== null && elapsed >= floor) {
        return timer;
      }
      return {
        accumulatedMs: Math.max(elapsed, floor),
        runningSince: action.now,
      };
    }
  }
}
