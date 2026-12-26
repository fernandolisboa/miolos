import type { TermoStats, TimedGame, TimedGameStats } from "@miolos/core";

import { formatElapsed, messages } from "../i18n";
import { BLANK_VALUE } from "../play/blank-value";
import { timeBuckets } from "./time-buckets";

export interface StatRow {
  readonly label: string;
  readonly value: string;
}

export interface StatBar {
  readonly label: string;
  readonly name: string;
  readonly value: string;
  readonly share: number;
}

function duration(ms: number | null): string {
  return ms === null ? messages.stats.emptyValue : formatElapsed(ms);
}

export function timedRows(
  game: TimedGame,
  block: TimedGameStats | undefined,
): readonly StatRow[] {
  const { best, average, solved } = messages.stats.rows;
  return [
    {
      label: best,
      value: block === undefined ? BLANK_VALUE : duration(block.bestMs),
    },
    {
      label: average,
      value: block === undefined ? BLANK_VALUE : duration(block.averageMs),
    },
    {
      label: solved[game],
      value: block === undefined ? BLANK_VALUE : String(block.solved),
    },
  ];
}

function bars(
  answered: readonly number[] | undefined,
  size: number,
  named: (
    count: number,
    index: number,
  ) => { readonly label: string; readonly name: string },
): readonly StatBar[] {
  const counts = answered ?? Array.from({ length: size }, () => 0);
  const largest = Math.max(...counts, 1);
  return counts.map((count, index) => ({
    ...named(count, index),
    value: answered === undefined ? BLANK_VALUE : String(count),
    share: count / largest,
  }));
}

export function timeBars(
  game: TimedGame,
  block: TimedGameStats | undefined,
): readonly StatBar[] {
  const buckets = timeBuckets(game);
  return bars(block?.histogram, buckets.length, (count, index) => ({
    label: buckets[index]?.label ?? "",
    name: messages.stats.histogram.aria(buckets[index]?.name ?? "", count),
  }));
}

export function guessBars(block: TermoStats | undefined): readonly StatBar[] {
  const { fail, failAria, rowAria } = messages.stats.termo;
  return bars(block?.distribution, 7, (count, index) =>
    index === 6
      ? { label: fail, name: failAria(count) }
      : { label: String(index + 1), name: rowAria(index + 1, count) },
  );
}
