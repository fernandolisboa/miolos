"use client";

import type { DailyCrosswordResponse } from "@miolos/core";
import { useCrosswordPlay } from "@miolos/play/crossword/use-crossword-play";

import { PlaySkeleton, PlayView } from "../crossword/play-view";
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
      skeleton={
        <PlaySkeleton
          date={daily.date}
          size={play.state.size}
          archive={archive}
        />
      }
      view={<PlayView play={play} archive={archive} />}
    />
  );
}
