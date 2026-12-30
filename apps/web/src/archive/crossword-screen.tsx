"use client";

import type { DailyCrosswordResponse } from "@miolos/core";
import { useCrosswordPlay } from "@miolos/play/crossword/use-crossword-play";

import { PlayView } from "../crossword/play-view";
import { ArchiveScreen } from "./archive-screen";
import { archiveChrome } from "./chrome";

export function ArchiveCrosswordScreen({
  daily,
}: {
  readonly daily: DailyCrosswordResponse;
}) {
  const play = useCrosswordPlay(daily);
  const archive = archiveChrome(daily.date);

  return (
    <ArchiveScreen
      game="crossword"
      state={play.state}
      view={<PlayView play={play} archive={archive} />}
    />
  );
}
