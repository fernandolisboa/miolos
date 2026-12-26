"use client";

import {
  type StatsResponse,
  type TermoStats,
  type TimedGame,
  type TimedGameStats,
} from "@miolos/core";
import { messages } from "@miolos/play/i18n";
import { BLANK_VALUE } from "@miolos/play/play/blank-value";
import { DAY_GAMES } from "@miolos/play/play/day-games";
import { guessBars, timeBars, timedRows } from "@miolos/play/stats/stats-bars";
import { useFullDays } from "@miolos/play/stats/use-full-days";
import { useStats } from "@miolos/play/stats/use-stats";

import { MedalsSection } from "../../src/medals/medals-section";
import { accentVars } from "../../src/play/accent";
import styles from "./page.module.css";
import { StatsCalendar } from "./stats-calendar";

const TIMED_ZERO: TimedGameStats = {
  solved: 0,
  bestMs: null,
  averageMs: null,
  averageSampleCount: 0,
  histogram: [0, 0, 0, 0, 0, 0],
};

const TERMO_ZERO: TermoStats = {
  solved: 0,
  distribution: [0, 0, 0, 0, 0, 0, 0],
};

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
  return (
    <article className={styles.gameCard} style={accentVars(game)}>
      <div aria-hidden className={styles.tape} />
      <p className={styles.cardKicker}>{messages.games[game].kicker}</p>
      <h2 className={styles.cardTitle}>{messages.games[game].name}</h2>
      {game === "termo" ? (
        <TermoBlock stats={stats} />
      ) : (
        <TimedBlock game={game} stats={stats} />
      )}
    </article>
  );
}

function TimedBlock({
  game,
  stats,
}: {
  readonly game: TimedGame;
  readonly stats: StatsResponse | null | undefined;
}) {
  const block =
    stats === undefined ? undefined : stats === null ? TIMED_ZERO : stats[game];
  return (
    <div data-stats-state={block === undefined ? "skeleton" : "value"}>
      <div className={styles.statRows}>
        {timedRows(game, block).map((row) => (
          <StatRow key={row.label} label={row.label} value={row.value} />
        ))}
      </div>
      <Histogram game={game} block={block} />
    </div>
  );
}

function StatRow({
  label,
  value,
}: {
  readonly label: string;
  readonly value: string;
}) {
  return (
    <div className={styles.statRow}>
      <span className={styles.statLabel}>{label}</span>
      <span className={`${styles.statValue} tabular-nums`}>{value}</span>
    </div>
  );
}

function Histogram({
  game,
  block,
}: {
  readonly game: TimedGame;
  readonly block: TimedGameStats | undefined;
}) {
  return (
    <div
      className={styles.histogram}
      aria-hidden={block === undefined ? true : undefined}
    >
      {timeBars(game, block).map((bar) => (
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

function TermoBlock({
  stats,
}: {
  readonly stats: StatsResponse | null | undefined;
}) {
  const block =
    stats === undefined ? undefined : stats === null ? TERMO_ZERO : stats.termo;
  return (
    <div data-stats-state={block === undefined ? "skeleton" : "value"}>
      <div className={styles.statRows}>
        <StatRow
          label={messages.stats.rows.solved.termo}
          value={block === undefined ? BLANK_VALUE : String(block.solved)}
        />
      </div>
      <div
        className={styles.distribution}
        aria-hidden={block === undefined ? true : undefined}
      >
        {guessBars(block).map((bar) => (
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
              {block === undefined ? BLANK_VALUE : bar.count}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}
