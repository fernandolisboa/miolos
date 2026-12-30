"use client";

import type { DailySudokuResponse } from "@miolos/core";
import { useSudokuPlay } from "@miolos/play/sudoku/use-sudoku-play";

import { PlayView } from "../sudoku/play-view";
import { ArchiveScreen } from "./archive-screen";
import { archiveChrome } from "./chrome";

export function ArchiveSudokuScreen({
  daily,
}: {
  readonly daily: DailySudokuResponse;
}) {
  const play = useSudokuPlay(daily);
  const archive = archiveChrome(daily.date);

  return (
    <ArchiveScreen
      game="sudoku"
      state={play.state}
      view={<PlayView play={play} archive={archive} />}
    />
  );
}
