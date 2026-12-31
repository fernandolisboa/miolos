import type { DayGameState, Game } from "@miolos/core";
import { useFetchedFreeHints } from "@miolos/play/api/use-fetched-free-hints";
import { useDailyClaim } from "@miolos/play/day/use-daily-claim";
import { FreeHintsContext } from "@miolos/play/play/free-hints";
import { spacing } from "@miolos/ui/tokens";
import { Fragment, useEffect, useState, type ReactNode } from "react";
import { View } from "react-native";

import { ArchivedPuzzle } from "../archive/archived-puzzle";
import { copy } from "../copy";
import { FailureCard } from "../day/failure-card";
import { retryKnownDay, useKnownDay } from "../day/known-day";
import { Notice } from "../day/notice";
import { useAccountEpoch } from "../platform/session";
import { hasHints } from "../play/has-hints";
import { useAnnouncement } from "../play/use-announcement";
import { DeskNotice } from "../ui/desk";
import { TextLink } from "../ui/text-link";
import { DailyCardPage, DailyUnavailable } from "./daily-card";
import { HeldPlace } from "./daily-place";
import {
  fetchDailyPuzzle,
  readDailyPuzzle,
  type DailyAnswer,
  type DailyPuzzle,
} from "./daily-puzzle";

interface Daily<G extends Game> {
  readonly game: G;
  readonly loading: ReactNode;
  readonly children: (
    daily: DailyPuzzle<G>,
    claim: DayGameState | undefined,
  ) => ReactNode;
}

export interface Archivable {
  readonly date?: string | undefined;
}

export function DailyRoute<G extends Game>({
  rules,
  date,
  ...daily
}: Daily<G> & Archivable & { readonly rules?: string }) {
  const account = useAccountEpoch();
  const route = (
    <HeldPlace key={account} game={daily.game} date={date} text={rules}>
      {date === undefined ? (
        <TodaysPuzzle {...daily} />
      ) : (
        <ArchivedPuzzle game={daily.game} date={date} loading={daily.loading}>
          {(puzzle) => daily.children(puzzle, undefined)}
        </ArchivedPuzzle>
      )}
    </HeldPlace>
  );
  return hasHints(daily.game) ? <FetchedHints>{route}</FetchedHints> : route;
}

function FetchedHints({ children }: { readonly children: ReactNode }) {
  return (
    <FreeHintsContext value={useFetchedFreeHints()}>
      {children}
    </FreeHintsContext>
  );
}

function TodaysPuzzle<G extends Game>({ game, loading, children }: Daily<G>) {
  const known = useKnownDay();
  const day = known.state === "none" ? undefined : known.day?.date;
  const { puzzle, answer, retry, leave } = useDailyPuzzle(game, day);
  const failed =
    answer?.kind === "failed"
      ? { because: answer.because, onRetry: retry }
      : known.state === "none"
        ? { because: known.because, onRetry: retryKnownDay }
        : undefined;
  const missing = answer?.kind === "missing";
  const waiting = puzzle === undefined && failed === undefined && !missing;
  useAnnouncement(waiting ? copy.daily.loading : null);
  const past =
    puzzle !== undefined && day !== undefined && puzzle.date < day
      ? puzzle.date
      : undefined;
  // Said here: the notice mounts again with every page the puzzle draws.
  useAnnouncement(past === undefined ? null : copy.daily.pastDay(past));

  if (puzzle !== undefined) {
    return (
      <DeskNotice
        value={
          past === undefined ? null : <PastDay date={past} onLeave={leave} />
        }
      >
        <Fragment key={puzzle.date}>
          <TodaysClaim game={game} puzzle={puzzle}>
            {children}
          </TodaysClaim>
        </Fragment>
      </DeskNotice>
    );
  }
  if (missing) {
    return <DailyUnavailable game={game} />;
  }
  if (failed !== undefined) {
    return (
      <DailyCardPage game={game}>
        <FailureCard {...failed} />
      </DailyCardPage>
    );
  }
  return loading;
}

function TodaysClaim<G extends Game>({
  game,
  puzzle,
  children,
}: Pick<Daily<G>, "game" | "children"> & {
  readonly puzzle: DailyPuzzle<G>;
}) {
  return children(puzzle, useDailyClaim(puzzle.date, game));
}

// The puzzle on the table stays there when the day moves on, until the player leaves it.
function useDailyPuzzle<G extends Game>(game: G, day: string | undefined) {
  const [puzzle, setPuzzle] = useState<DailyPuzzle<G>>();
  const [answered, setAnswered] = useState<{
    readonly day: string;
    readonly answer: DailyAnswer<G>;
  }>();
  const answer = answered?.day === day ? answered?.answer : undefined;

  if (puzzle === undefined && day !== undefined) {
    const kept = readDailyPuzzle(game, day);
    if (kept !== undefined) {
      setPuzzle(kept);
    }
  }

  const asks = puzzle === undefined && answer === undefined;
  useEffect(() => {
    if (!asks || day === undefined) {
      return;
    }
    let current = true;
    void fetchDailyPuzzle(game, day).then((next) => {
      if (!current) {
        return;
      }
      if (next.kind === "puzzle") {
        setPuzzle(next.puzzle);
      } else {
        setAnswered({ day, answer: next });
      }
    });
    return () => {
      current = false;
    };
  }, [asks, game, day]);

  return {
    puzzle,
    answer,
    retry: () => {
      setAnswered(undefined);
    },
    leave: () => {
      setPuzzle(undefined);
    },
  };
}

function PastDay({
  date,
  onLeave,
}: {
  readonly date: string;
  readonly onLeave: () => void;
}) {
  return (
    <View style={{ paddingTop: spacing[3], paddingHorizontal: spacing[4] }}>
      <Notice text={copy.daily.pastDay(date)} quiet>
        <TextLink label={copy.daily.openToday} onPress={onLeave} />
      </Notice>
    </View>
  );
}
