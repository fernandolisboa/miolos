"use client";

import type { DayGameState, Game } from "@miolos/core";
import { termoGuessesOn } from "@miolos/play/hub/done-summary";
import { formatElapsed, messages } from "@miolos/play/i18n";
import {
  nextPendingDaily,
  playedOutcome,
} from "@miolos/play/play/conclusion-day";
import { useDayState } from "@miolos/play/play/day-state";
import { termoOutcome } from "@miolos/play/play/termo-outcome";
import type { ConclusionCopy } from "@miolos/play/play/types";
import { useStats } from "@miolos/play/stats/use-stats";

import { accentVars } from "./accent";
import {
  ConclusionAside,
  ConclusionCardHead,
  ConclusionTopBar,
  OutcomeStamp,
  ShippedStamp,
} from "./conclusion-chrome";
import { ConclusionStatsBody } from "./conclusion-stats";
import styles from "./conclusion-view.module.css";

export function RemoteConclusionView({
  game,
  date,
  copy,
  claim,
}: {
  readonly game: Game;
  readonly date: string;
  readonly copy: ConclusionCopy;
  readonly claim: DayGameState;
}) {
  const dayState = useDayState(date);
  const stats = useStats();
  const accent = accentVars(game);
  const played = claim.status === "played";
  const playedStamp = playedOutcome(copy, played);
  const remote = messages.conclusion.remote;

  const next = nextPendingDaily((dayGame) => dayState[dayGame]);

  return (
    <main
      className={`${styles.page} ${styles.pageResult}`}
      style={accent}
      data-conclusion-state={played ? "lost" : "result"}
      data-conclusion-remote=""
    >
      <ConclusionTopBar date={date} kicker={copy.kicker} />

      <article className={styles.resultCard}>
        <ConclusionCardHead copy={copy} />
        <div className={styles.stampRow}>
          {game === "termo" ? (
            <RemoteTermoStamp
              title={copy.title}
              played={played}
              guesses={termoGuessesOn(stats, date)}
            />
          ) : playedStamp !== undefined ? (
            <OutcomeStamp outcome={playedStamp} />
          ) : (
            <RemoteShippedStamp title={copy.title} claim={claim} />
          )}
        </div>

        <p className={styles.remoteNote}>
          {played ? remote.playedNote : remote.completedNote}
        </p>
        <p role="status" className={styles.remoteBody}>
          {played ? remote.playedBody : remote.completedBody}
        </p>

        {stats !== null && (
          <ConclusionStatsBody
            game={game}
            date={date}
            stats={stats}
            elapsedMs={claim.elapsedMs}
            lost={played}
          />
        )}
      </article>

      <ConclusionAside
        streak
        entryOf={(dayGame) => dayState[dayGame]}
        next={next}
      />
    </main>
  );
}

function RemoteShippedStamp({
  title,
  claim,
}: {
  readonly title: string;
  readonly claim: DayGameState;
}) {
  if (claim.elapsedMs !== undefined && claim.hintsUsed !== undefined) {
    return (
      <ShippedStamp
        title={title}
        stamp={{ elapsedMs: claim.elapsedMs, hintsUsed: claim.hintsUsed }}
      />
    );
  }
  if (claim.elapsedMs === undefined) {
    return (
      <div
        className={styles.stamp}
        role="img"
        aria-label={messages.conclusion.remote.stampBareAria(title)}
      >
        <span aria-hidden className={styles.stampLabel}>
          {messages.conclusion.stampLabel}
        </span>
      </div>
    );
  }
  const elapsed = formatElapsed(claim.elapsedMs);
  return (
    <div
      className={styles.stamp}
      role="img"
      aria-label={messages.conclusion.remote.stampTimeAria(title, elapsed)}
    >
      <span aria-hidden className={styles.stampLabel}>
        {messages.conclusion.stampLabel}
      </span>
      <span aria-hidden className={styles.stampTime}>
        {elapsed}
      </span>
    </div>
  );
}

function RemoteTermoStamp({
  title,
  played,
  guesses,
}: {
  readonly title: string;
  readonly played: boolean;
  readonly guesses: number | null;
}) {
  if (played) {
    return <OutcomeStamp outcome={termoOutcome(null)} />;
  }
  if (guesses === null) {
    return (
      <div
        className={styles.stamp}
        role="img"
        aria-label={messages.conclusion.remote.stampBareAria(title)}
      >
        <span aria-hidden className={styles.stampLabel}>
          {messages.games.termo.outcome.wonLabel}
        </span>
      </div>
    );
  }
  return <OutcomeStamp outcome={termoOutcome(guesses)} />;
}
