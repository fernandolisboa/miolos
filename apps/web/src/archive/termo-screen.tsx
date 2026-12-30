"use client";

import type { DailyTermoResponse } from "@miolos/core";
import { useTermoPlay } from "@miolos/play/termo/use-termo-play";

import { PlayView } from "../termo/play-view";
import { ArchiveScreen } from "./archive-screen";
import { archiveChrome } from "./chrome";

export function ArchiveTermoScreen({
  daily,
}: {
  readonly daily: DailyTermoResponse;
}) {
  const play = useTermoPlay(daily);
  const archive = archiveChrome(daily.date);

  return (
    <ArchiveScreen
      game="termo"
      state={play.state}
      unavailable={play.unavailable}
      view={<PlayView play={play} chrome={archive} />}
    />
  );
}
