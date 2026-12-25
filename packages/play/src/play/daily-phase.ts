import type { DayGameState } from "@miolos/core";

import type { PlayCore } from "./types";
import { isClosedAndFrozen } from "./use-play-lifecycle";

export type DailyPhase =
  | { readonly kind: "missing" | "waiting" | "board" | "over" }
  | { readonly kind: "elsewhere"; readonly claim: DayGameState };

export function dailyPhase({
  state,
  claim,
  unavailable = false,
}: {
  readonly state: PlayCore;
  readonly claim: DayGameState | undefined;
  readonly unavailable?: boolean;
}): DailyPhase {
  if (unavailable) {
    return { kind: "missing" };
  }
  if (!state.hydrated) {
    return { kind: "waiting" };
  }
  if (isClosedAndFrozen(state)) {
    return { kind: "over" };
  }
  return claim === undefined ? { kind: "board" } : { kind: "elsewhere", claim };
}
