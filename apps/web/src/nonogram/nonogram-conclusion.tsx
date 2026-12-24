"use client";

import { messages } from "@miolos/play/i18n";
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
  const fromRecord: ConclusionPicture | undefined =
    stored?.game === "nonogram" && stored.concluded && stored.grid !== undefined
      ? {
          size: stored.size,
          cells: stored.grid,
          label: messages.games.nonogram.reveal.aria,
        }
      : undefined;

  const claim = useServerDayClaim(date, "nonogram");

  const resolved = fromRecord ?? picture;

  const named =
    resolved && claim?.motifName
      ? {
          ...resolved,
          name: claim.motifName,
          lead: messages.games.nonogram.reveal.lead,
          label: messages.games.nonogram.reveal.namedAria(claim.motifName),
        }
      : resolved;

  const toned =
    named && claim?.motifTones ? { ...named, tones: claim.motifTones } : named;

  return (
    <ConclusionView
      game="nonogram"
      date={date}
      copy={messages.games.nonogram.conclusion}
      result={result}
      figure={
        toned === undefined ? undefined : <PictureFigure picture={toned} />
      }
    />
  );
}
