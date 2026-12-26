import { calendarDateString, type Game } from "@miolos/core";
import { platform } from "@miolos/play/platform";
import { useEffect, useState, type ReactNode } from "react";

import { copy } from "../copy";
import { DailyCardPage, DailyUnavailable } from "../daily/daily-card";
import type { DailyPuzzle } from "../daily/daily-puzzle";
import { FailureCard } from "../day/failure-card";
import { useAnnouncement } from "../play/use-announcement";
import { readArchivedPuzzle, type ArchiveAnswer } from "./archive-read";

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
  const [answer, setAnswer] = useState<
    ArchiveAnswer<DailyPuzzle<G>> | undefined
  >(() =>
    calendarDateString.safeParse(date).success
      ? undefined
      : { kind: "missing" },
  );
  const asks = answer === undefined;
  const failed = answer?.kind === "failed";
  useAnnouncement(asks ? copy.daily.loading : null);

  useEffect(() => {
    if (!asks) {
      return;
    }
    let current = true;
    void readArchivedPuzzle(game, date).then((next) => {
      if (current) {
        setAnswer(next);
      }
    });
    return () => {
      current = false;
    };
  }, [asks, game, date]);

  useEffect(() => {
    if (failed) {
      return platform().lifecycle.listen("online", () => {
        setAnswer(undefined);
      });
    }
  }, [failed]);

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
          onRetry={() => {
            setAnswer(undefined);
          }}
        />
      </DailyCardPage>
    );
  }
  return loading;
}
