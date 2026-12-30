"use client";

import type { DailyCrosswordResponse } from "@miolos/core";
import { useCrosswordPlay } from "@miolos/play/crossword/use-crossword-play";
import { useServerDayClaim } from "@miolos/play/play/day-state";

import { DailyScreen } from "../play/daily-screen";
import { PlayView } from "./play-view";

export function CrosswordScreen({
  daily,
}: {
  readonly daily: DailyCrosswordResponse;
}) {
  const claim = useServerDayClaim(daily.date, "crossword");
  const play = useCrosswordPlay(daily, claim !== undefined);

  return (
    <DailyScreen
      game="crossword"
      claim={claim}
      state={play.state}
      result={{ elapsedMs: play.elapsed, hintsUsed: play.state.hint.used }}
      view={<PlayView play={play} />}
    />
  );
}
