"use client";

import type { DailyBinairoResponse } from "@miolos/core";
import { useBinairoPlay } from "@miolos/play/binairo/use-binairo-play";

import { PlayView } from "../binairo/play-view";
import { ArchiveScreen } from "./archive-screen";
import { archiveChrome } from "./chrome";

export function ArchiveBinairoScreen({
  daily,
}: {
  readonly daily: DailyBinairoResponse;
}) {
  const play = useBinairoPlay(daily);
  const archive = archiveChrome(daily.date);

  return (
    <ArchiveScreen
      game="binairo"
      state={play.state}
      view={<PlayView play={play} archive={archive} />}
    />
  );
}
