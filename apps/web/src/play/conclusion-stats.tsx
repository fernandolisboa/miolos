"use client";

import type { Game, StatsResponse } from "@miolos/core";
import { BLANK_VALUE } from "@miolos/play/play/blank-value";
import { closingLine, todayBar } from "@miolos/play/stats/result-stats";
import { guessBars, timeBars, timedRows } from "@miolos/play/stats/stats-bars";
import { useStats } from "@miolos/play/stats/use-stats";

import styles from "./conclusion-view.module.css";

export function ConclusionStats({
  game,
  date,
  elapsedMs,
  lost,
}: {
  readonly game: Game;
  readonly date: string;
  readonly elapsedMs: number | undefined;
  readonly lost: boolean;
}) {
  const stats = useStats();
  if (stats === null) {
    return null;
  }
  return (
    <ConclusionStatsBody
      game={game}
      date={date}
      stats={stats}
      elapsedMs={elapsedMs}
      lost={lost}
    />
  );
}

export function ConclusionStatsBody({
  game,
  date,
  stats,
  elapsedMs,
  lost,
}: {
  readonly game: Game;
  readonly date: string;
  readonly stats: StatsResponse | undefined;
  readonly elapsedMs: number | undefined;
  readonly lost: boolean;
}) {
  const loaded = stats !== undefined;
  const result = { game, date, stats, elapsedMs, lost };
  const today = todayBar(result);
  if (game === "termo") {
    return (
      <div
        className={styles.statsBlock}
        aria-hidden={loaded ? undefined : true}
        data-stats-state={loaded ? "value" : "skeleton"}
      >
        <div className={styles.distribution}>
          {guessBars(stats?.termo).map((bar, index) => (
            <div
              key={bar.label}
              role="img"
              aria-label={bar.name}
              className={styles.distRow}
              data-today={today === index ? "" : undefined}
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
                {loaded ? bar.count : BLANK_VALUE}
              </span>
            </div>
          ))}
        </div>
      </div>
    );
  }
  const block = stats?.[game];
  const closing = closingLine(result);
  return (
    <div
      className={styles.statsBlock}
      aria-hidden={loaded ? undefined : true}
      data-stats-state={loaded ? "value" : "skeleton"}
    >
      <div className={styles.statRows}>
        {timedRows(game, block).map((row) => (
          <div key={row.label} className={styles.statRow}>
            <span className={styles.statLabel}>{row.label}</span>
            <span className={`${styles.statValue} tabular-nums`}>
              {row.value}
            </span>
          </div>
        ))}
      </div>
      <div className={styles.histogram}>
        {timeBars(game, block).map((bar, index) => (
          <div
            key={bar.label}
            role="img"
            aria-label={bar.name}
            className={styles.bucket}
            data-today={today === index ? "" : undefined}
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

      {closing !== undefined && <p className={styles.closingLine}>{closing}</p>}
    </div>
  );
}
