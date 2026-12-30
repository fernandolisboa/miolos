"use client";

import { type StatsResponse } from "@miolos/core";
import { messages } from "@miolos/play/i18n";
import { BLANK_VALUE } from "@miolos/play/play/blank-value";
import { DAY_GAMES } from "@miolos/play/play/day-games";
import { flushPendingCompletions } from "@miolos/play/play/sync";
import { retryFailedMint } from "@miolos/play/session/bootstrap";
import { gameStats, hasNoResults } from "@miolos/play/stats/game-stats";
import type { StatBar, StatRow as Row } from "@miolos/play/stats/stats-bars";
import { useFullDays } from "@miolos/play/stats/use-full-days";
import { useStats } from "@miolos/play/stats/use-stats";
import { useStatsCalendar } from "@miolos/play/stats/use-stats-calendar";
import { useState, type ReactNode } from "react";

import { MedalsSection } from "../../src/medals/medals-section";
import { accentVars } from "../../src/play/accent";
import styles from "./page.module.css";
import { StatsCalendar } from "./stats-calendar";

export function StatsView() {
  const [attempt, setAttempt] = useState(0);
  const retry = () => {
    // A first visit with the API down left no session to read with, and a game
    // finished offline has to be in the numbers it is about to read.
    void retryFailedMint()
      .then(() => flushPendingCompletions())
      .finally(() => {
        setAttempt((past) => past + 1);
      });
  };

  return <Statistics key={attempt} onRetry={retry} />;
}

function Statistics({ onRetry }: { readonly onRetry: () => void }) {
  const stats = useStats();
  const fullDays = useFullDays();
  const calendar = useStatsCalendar();

  if (stats === null || fullDays === null || calendar === null) {
    return (
      <Notice role="alert" body={messages.stats.fault}>
        <button type="button" className={styles.retry} onClick={onRetry}>
          {messages.freePlay.error.retry}
        </button>
      </Notice>
    );
  }

  const empty = stats !== undefined && hasNoResults(stats);
  return (
    <>
      {empty ? (
        <Notice
          title={messages.stats.empty.title}
          body={messages.stats.empty.body}
        />
      ) : (
        <div className={styles.summaries}>
          <SummaryCount
            copy={messages.stats.fullDays}
            count={fullDays?.dates.length}
          />
          <SummaryCount
            copy={messages.stats.perfectDays}
            count={stats?.perfectDays}
          />
        </div>
      )}

      <MedalsSection />
      {!empty && (
        <section className={styles.games}>
          {DAY_GAMES.map((game) => (
            <GameBlock key={game} game={game} stats={stats} />
          ))}
        </section>
      )}
      <StatsCalendar calendar={calendar} fullDates={fullDays?.dates} />
    </>
  );
}

function Notice({
  role,
  title,
  body,
  children,
}: {
  readonly role?: "alert";
  readonly title?: string;
  readonly body: string;
  readonly children?: ReactNode;
}) {
  return (
    <div className={styles.notice} role={role}>
      {title !== undefined && <h2 className={styles.noticeTitle}>{title}</h2>}
      <p className={styles.noticeBody}>{body}</p>
      {children}
    </div>
  );
}

function SummaryCount({
  copy,
  count,
}: {
  readonly copy: {
    readonly label: (n?: number) => string;
    readonly aria: (n: number) => string;
  };
  readonly count: number | undefined;
}) {
  const loaded = count !== undefined;
  return (
    <section
      className={styles.summary}
      aria-label={loaded ? copy.aria(count) : undefined}
      aria-hidden={loaded ? undefined : true}
      data-stats-state={loaded ? "value" : "skeleton"}
    >
      <span aria-hidden className={`${styles.summaryNumeral} tabular-nums`}>
        {loaded ? count : BLANK_VALUE}
      </span>
      <span aria-hidden className={styles.summaryLabel}>
        {copy.label(count)}
      </span>
    </section>
  );
}

function GameBlock({
  game,
  stats,
}: {
  readonly game: (typeof DAY_GAMES)[number];
  readonly stats: StatsResponse | undefined;
}) {
  const { rows, bars } = gameStats(game, stats);
  const waiting = stats === undefined;
  return (
    <article className={styles.gameCard} style={accentVars(game)}>
      <div aria-hidden className={styles.tape} />
      <p className={styles.cardKicker}>{messages.games[game].kicker}</p>
      <h2 className={styles.cardTitle}>{messages.games[game].name}</h2>
      <div data-stats-state={waiting ? "skeleton" : "value"}>
        <div className={styles.statRows}>
          {rows.map((row) => (
            <StatRow key={row.label} {...row} />
          ))}
        </div>
        {game === "termo" ? (
          <Distribution bars={bars} waiting={waiting} />
        ) : (
          <Histogram bars={bars} waiting={waiting} />
        )}
      </div>
    </article>
  );
}

function StatRow({ label, value }: Row) {
  return (
    <div className={styles.statRow}>
      <span className={styles.statLabel}>{label}</span>
      <span className={`${styles.statValue} tabular-nums`}>{value}</span>
    </div>
  );
}

interface BarsProps {
  readonly bars: readonly StatBar[];
  readonly waiting: boolean;
}

function Histogram({ bars, waiting }: BarsProps) {
  return (
    <div className={styles.histogram} aria-hidden={waiting ? true : undefined}>
      {bars.map((bar) => (
        <div
          key={bar.label}
          role="img"
          aria-label={bar.name}
          className={styles.bucket}
        >
          <div aria-hidden className={styles.bucketTrack}>
            <div
              className={styles.bucketBar}
              style={{ height: `${String(bar.share * 100)}%` }}
            />
          </div>
          <span aria-hidden className={`${styles.bucketLabel} tabular-nums`}>
            {bar.label}
          </span>
        </div>
      ))}
    </div>
  );
}

function Distribution({ bars, waiting }: BarsProps) {
  return (
    <div
      className={styles.distribution}
      aria-hidden={waiting ? true : undefined}
    >
      {bars.map((bar) => (
        <div
          key={bar.label}
          role="img"
          aria-label={bar.name}
          className={styles.distRow}
        >
          <span aria-hidden className={`${styles.distLabel} tabular-nums`}>
            {bar.label}
          </span>
          <div aria-hidden className={styles.distTrack}>
            <div
              className={styles.distBar}
              style={{ width: `${String(bar.share * 100)}%` }}
            />
          </div>
          <span aria-hidden className={`${styles.distCount} tabular-nums`}>
            {bar.value}
          </span>
        </div>
      ))}
    </div>
  );
}
