import type { DayGameState, Game } from "@miolos/core";
import { useState } from "react";

import { useDayTruth } from "./day-truth";

// The last answer for the puzzle's own date outlives the day moving on.
export function useDailyClaim(
  date: string,
  game: Game,
): DayGameState | undefined {
  const truth = useDayTruth();
  const live = truth?.date === date ? truth.games[game] : undefined;
  const [last, setLast] = useState(live);
  if (live !== undefined && live !== last) {
    setLast(live);
  }
  const claim = live ?? last;
  return claim?.status === "pending" ? undefined : claim;
}
