"use client";

import { messages } from "@miolos/play/i18n";
import { dayPicture } from "@miolos/play/nonogram/day-picture";
import { useServerDayClaim } from "@miolos/play/play/day-state";
import type {
  ConclusionPicture,
  ConclusionResult,
} from "@miolos/play/play/types";
import { useRecordSnapshot } from "@miolos/play/play/use-record-snapshot";

import { ConclusionView, PictureFigure } from "../play/conclusion-view";

export function NonogramConclusion({
  date,
  result,
  picture,
}: {
  readonly date: string;
  readonly result?: ConclusionResult;
  readonly picture?: ConclusionPicture;
}) {
  const snapshot = useRecordSnapshot("nonogram", date);
  const stored = snapshot.hydrated ? snapshot.record : undefined;
  const claim = useServerDayClaim(date, "nonogram");

  const shown =
    stored?.game === "nonogram" && stored.concluded && stored.grid !== undefined
      ? { size: stored.size, cells: stored.grid }
      : picture;
  const resolved = shown && dayPicture(shown.size, shown.cells, claim);

  return (
    <ConclusionView
      game="nonogram"
      date={date}
      copy={messages.games.nonogram.conclusion}
      result={result}
      figure={
        resolved === undefined ? undefined : (
          <PictureFigure picture={resolved} />
        )
      }
    />
  );
}
