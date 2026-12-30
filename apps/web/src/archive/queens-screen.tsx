"use client";

import type { DailyQueensResponse } from "@miolos/core";
import { useQueensPlay } from "@miolos/play/queens/use-queens-play";

import { PlayView } from "../queens/play-view";
import { ArchiveScreen } from "./archive-screen";
import { archiveChrome } from "./chrome";

export function ArchiveQueensScreen({
  daily,
}: {
  readonly daily: DailyQueensResponse;
}) {
  const play = useQueensPlay(daily);
  const archive = archiveChrome(daily.date);

  return (
    <ArchiveScreen
      game="queens"
      state={play.state}
      view={<PlayView play={play} archive={archive} />}
    />
  );
}
