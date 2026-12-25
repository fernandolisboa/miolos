"use client";

import { messages } from "@miolos/play/i18n";
import type { ConclusionResult } from "@miolos/play/play/types";
import { useRecordSnapshot } from "@miolos/play/play/use-record-snapshot";
import { termoAnswer, termoOutcome } from "@miolos/play/play/termo-outcome";

import { ConclusionView } from "../play/conclusion-view";

export interface TermoOutcomeSource {
  readonly won: boolean;

  readonly used: number;

  readonly canonical: string;
}

export function TermoConclusion({
  date,
  result,
  live,
}: {
  readonly date: string;
  readonly result?: ConclusionResult;
  readonly live?: TermoOutcomeSource;
}) {
  const snapshot = useRecordSnapshot("termo", date);
  const stored = snapshot.hydrated ? snapshot.record : undefined;

  const fromRecord: TermoOutcomeSource | undefined =
    stored?.game === "termo" &&
    stored.concluded &&
    stored.outcome !== undefined &&
    stored.answer !== undefined
      ? {
          won: stored.outcome === "won",
          used: stored.guesses.length,
          canonical: stored.answer,
        }
      : undefined;

  const source = fromRecord ?? live;
  const wonIn = source?.won ? source.used : null;

  return (
    <ConclusionView
      game="termo"
      date={date}
      copy={messages.games.termo.conclusion}
      result={result}
      outcome={source && termoOutcome(wonIn)}
      answer={source && termoAnswer(wonIn, source.canonical)}
    />
  );
}
