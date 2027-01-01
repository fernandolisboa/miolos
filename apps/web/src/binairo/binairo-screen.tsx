"use client";

import type { DailyBinairoResponse } from "@miolos/core";
import { useBinairoPlay } from "@miolos/play/binairo/use-binairo-play";
import { useDailyClaim } from "@miolos/play/day/use-daily-claim";

import { DailyScreen } from "../play/daily-screen";
import { PlayView } from "./play-view";

export function BinairoScreen({
  daily,
}: {
  readonly daily: DailyBinairoResponse;
}) {
  const claim = useDailyClaim(daily.date, "binairo");
  const play = useBinairoPlay(daily, claim !== undefined);

  return (
    <DailyScreen
      game="binairo"
      claim={claim}
      state={play.state}
      result={{ elapsedMs: play.elapsed, hintsUsed: play.state.hint.used }}
      view={<PlayView play={play} />}
    />
  );
}
