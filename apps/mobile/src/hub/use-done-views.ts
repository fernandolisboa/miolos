import type { Game } from "@miolos/core";
import {
  doneView,
  termoDoneView,
  type DoneView,
} from "@miolos/play/hub/done-summary";
import { useServerDayClaim, type DayEntry } from "@miolos/play/play/day-state";

import { useTermoStats } from "../day/termo-stats";

export type DoneViews = (game: Game) => DoneView | undefined;

export function useDoneViews(
  date: string,
  entries: Readonly<Record<Game, DayEntry>>,
): DoneViews {
  const claim = useServerDayClaim(date, "termo");
  const stats = useTermoStats(claim?.status === "completed");

  return (game) => {
    const entry = entries[game];
    if (entry.status === "pending") {
      return undefined;
    }
    return game === "termo" && entry.status === "completed"
      ? termoDoneView(stats, date)
      : doneView(game, entry);
  };
}
