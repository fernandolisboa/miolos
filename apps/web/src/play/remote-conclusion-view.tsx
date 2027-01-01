"use client";

import type { DayGameState, Game } from "@miolos/core";
import { termoGuessesOn } from "@miolos/play/hub/done-summary";
import { messages } from "@miolos/play/i18n";
import { dayEntries } from "@miolos/play/play/conclusion-day";
import { useDayState } from "@miolos/play/play/day-state";
import { remoteFace } from "@miolos/play/play/stamp-face";
import type { ConclusionCopy } from "@miolos/play/play/types";
import { useStats } from "@miolos/play/stats/use-stats";

import { accentVars } from "./accent";
import {
  ConclusionAside,
  ConclusionCardHead,
  ConclusionTopBar,
  Stamp,
} from "./conclusion-chrome";
import { ConclusionStats } from "./conclusion-stats";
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
  const remote = messages.conclusion.remote;

  const termoGuesses = termoGuessesOn(stats, date);
  const entryOf = dayEntries({
    day: dayState,
    ended: {
      game,
      entry: { status: claim.status, elapsedMs: claim.elapsedMs },
    },
    termoGuesses,
  });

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
          <Stamp face={remoteFace(game, claim, termoGuesses)} />
        </div>

        <p className={styles.remoteNote}>
          {played ? remote.playedNote : remote.completedNote}
        </p>
        <p role="status" className={styles.remoteBody}>
          {played ? remote.playedBody : remote.completedBody}
        </p>

        {stats !== null && (
          <ConclusionStats
            game={game}
            date={date}
            stats={stats}
            elapsedMs={claim.elapsedMs}
            lost={played}
          />
        )}
      </article>

      <ConclusionAside date={date} streak entryOf={entryOf} />
    </main>
  );
}
