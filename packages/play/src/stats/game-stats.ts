import type {
  Game,
  StatsResponse,
  TermoStats,
  TimedGame,
  TimedGameStats,
} from "@miolos/core";

import { formatElapsed, messages } from "../i18n";
import { BLANK_VALUE } from "../play/blank-value";
import { timeBuckets } from "./time-buckets";

export interface StatRow {
  readonly label: string;
  readonly value: string;
}

export interface StatBar {
  readonly key: string;
  readonly label: string;
  readonly aria: string;
  readonly count: number;
}

interface GameStats {
  readonly rows: readonly StatRow[];
  readonly bars: readonly StatBar[];
}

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

export function gameStats(
  game: Game,
  stats: StatsResponse | null | undefined,
): GameStats {
  const waiting = stats === undefined;
  return game === "termo"
    ? termo(stats?.termo ?? TERMO_ZERO, waiting)
    : timed(game, stats?.[game] ?? TIMED_ZERO, waiting);
}

function timed(
  game: TimedGame,
  block: TimedGameStats,
  waiting: boolean,
): GameStats {
  const time = (ms: number | null) =>
    ms === null ? messages.stats.emptyValue : formatElapsed(ms);
  const buckets = timeBuckets(game);
  const { rows, histogram } = messages.stats;
  return {
    rows: [
      { label: rows.best, value: time(block.bestMs) },
      { label: rows.average, value: time(block.averageMs) },
      { label: rows.solved[game], value: String(block.solved) },
    ].map((row) => (waiting ? { ...row, value: BLANK_VALUE } : row)),
    bars: block.histogram.map((count, index) => {
      const bucket = buckets[index];
      return {
        key: bucket?.label ?? "",
        label: bucket?.label ?? "",
        aria: histogram.aria(bucket?.name ?? "", count),
        count,
      };
    }),
  };
}

function termo(block: TermoStats, waiting: boolean): GameStats {
  const copy = messages.stats.termo;
  return {
    rows: [
      {
        label: messages.stats.rows.solved.termo,
        value: waiting ? BLANK_VALUE : String(block.solved),
      },
    ],
    bars: block.distribution.map((count, index) => {
      const fail = index === block.distribution.length - 1;
      const label = fail ? copy.fail : String(index + 1);
      return {
        key: label,
        label,
        aria: fail ? copy.failAria(count) : copy.rowAria(index + 1, count),
        count,
      };
    }),
  };
}
