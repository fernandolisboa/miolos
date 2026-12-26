import { calendarDateString, type Game } from "@miolos/core";
import { useCallback, type ReactNode } from "react";

import { copy } from "../copy";
import { DailyCardPage, DailyUnavailable } from "../daily/daily-card";
import type { DailyPuzzle } from "../daily/daily-puzzle";
import { FailureCard } from "../day/failure-card";
import { useAnnouncement } from "../play/use-announcement";
import { readArchivedPuzzle, type ArchiveAnswer } from "./archive-read";
import { useArchiveAnswer } from "./use-archive-read";

// Read on each opening and never stored, so a withdrawn puzzle is gone at once.
export function ArchivedPuzzle<G extends Game>({
  game,
  date,
  loading,
  children,
}: {
  readonly game: G;
  readonly date: string;
  readonly loading: ReactNode;
  readonly children: (puzzle: DailyPuzzle<G>) => ReactNode;
}) {
  const read = useCallback(
    (): Promise<ArchiveAnswer<DailyPuzzle<G>>> =>
      calendarDateString.safeParse(date).success
        ? readArchivedPuzzle(game, date)
        : Promise.resolve({ kind: "missing" }),
    [game, date],
  );
  // A puzzle that came stays on the board: only a failed read is made again.
  const { answer, retry } = useArchiveAnswer(
    read,
    (last) => last === undefined || last.kind === "failed",
  );
  useAnnouncement(answer === undefined ? copy.daily.loading : null);

  if (answer?.kind === "read") {
    return children(answer.value);
  }
  if (answer?.kind === "missing") {
    return <DailyUnavailable game={game} />;
  }
  if (answer?.kind === "failed") {
    return (
      <DailyCardPage game={game}>
        <FailureCard
          because={answer.because}
          texts={copy.archive}
          onRetry={retry}
        />
      </DailyCardPage>
    );
  }
  return loading;
}
