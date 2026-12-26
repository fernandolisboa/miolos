import type {
  Game,
  StatsResponse,
  TermoStats,
  TimedGameStats,
} from "@miolos/core";

import { messages } from "../i18n";
import { BLANK_VALUE } from "../play/blank-value";
import {
  guessBars,
  timeBars,
  timedRows,
  type StatBar,
  type StatRow,
} from "./stats-bars";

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
): { readonly rows: readonly StatRow[]; readonly bars: readonly StatBar[] } {
  if (game === "termo") {
    const block = stats === null ? TERMO_ZERO : stats?.termo;
    return {
      rows: [
        {
          label: messages.stats.rows.solved.termo,
          value: block === undefined ? BLANK_VALUE : String(block.solved),
        },
      ],
      bars: guessBars(block),
    };
  }
  const block = stats === null ? TIMED_ZERO : stats?.[game];
  return { rows: timedRows(game, block), bars: timeBars(game, block) };
}
