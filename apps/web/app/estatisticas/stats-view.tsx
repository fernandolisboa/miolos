"use client";

import { type StatsResponse } from "@miolos/core";
import { messages } from "@miolos/play/i18n";
import { BLANK_VALUE } from "@miolos/play/play/blank-value";
import { DAY_GAMES } from "@miolos/play/play/day-games";
import {
  gameStats,
  type StatBar,
  type StatRow as Row,
} from "@miolos/play/stats/game-stats";
import { useFullDays } from "@miolos/play/stats/use-full-days";
import { useStats } from "@miolos/play/stats/use-stats";

import { MedalsSection } from "../../src/medals/medals-section";
import { accentVars } from "../../src/play/accent";
import styles from "./page.module.css";
import { StatsCalendar } from "./stats-calendar";

export function StatsView() {
  const stats = useStats();
  const fullDaysRead = useFullDays();

  return (
    <>
      <div className={styles.summaries}>
        {fullDaysRead !== null && (
          <SummaryCount
            copy={messages.stats.fullDays}
            count={fullDaysRead?.dates.length}
          />
        )}
        <SummaryCount
          copy={messages.stats.perfectDays}
          count={stats === undefined ? undefined : (stats?.perfectDays ?? 0)}
        />
      </div>

      <MedalsSection />
      <section className={styles.games}>
        {DAY_GAMES.map((game) => (
          <GameBlock key={game} game={game} stats={stats} />
        ))}
      </section>
      <StatsCalendar
        fullDates={
          fullDaysRead === undefined ? undefined : (fullDaysRead?.dates ?? [])
        }
      />
    </>
  );
}

function SummaryCount({
  copy,
  count,
}: {
  readonly copy: {
    readonly label: string;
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
        {copy.label}
      </span>
    </section>
  );
}

function GameBlock({
  game,
  stats,
}: {
  readonly game: (typeof DAY_GAMES)[number];
  readonly stats: StatsResponse | null | undefined;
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

function maxCount(bars: readonly StatBar[]): number {
  return Math.max(...bars.map((bar) => bar.count), 1);
}

function Histogram({ bars, waiting }: BarsProps) {
  const max = maxCount(bars);
  return (
    <div className={styles.histogram} aria-hidden={waiting ? true : undefined}>
      {bars.map((bar) => (
        <div
          key={bar.key}
          role="img"
          aria-label={bar.aria}
          className={styles.bucket}
        >
          <div aria-hidden className={styles.bucketTrack}>
            <div
              className={styles.bucketBar}
              style={{ height: `${String((bar.count / max) * 100)}%` }}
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
  const max = maxCount(bars);
  return (
    <div
      className={styles.distribution}
      aria-hidden={waiting ? true : undefined}
    >
      {bars.map((bar) => (
        <div
          key={bar.key}
          role="img"
          aria-label={bar.aria}
          className={styles.distRow}
        >
          <span aria-hidden className={`${styles.distLabel} tabular-nums`}>
            {bar.label}
          </span>
          <div aria-hidden className={styles.distTrack}>
            <div
              className={styles.distBar}
              style={{ width: `${String((bar.count / max) * 100)}%` }}
            />
          </div>
          <span aria-hidden className={`${styles.distCount} tabular-nums`}>
            {waiting ? BLANK_VALUE : bar.count}
          </span>
        </div>
      ))}
    </div>
  );
}
