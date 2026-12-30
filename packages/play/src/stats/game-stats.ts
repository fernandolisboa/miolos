import { TIMED_GAMES, type Game, type StatsResponse } from "@miolos/core";

import { messages } from "../i18n";
import { BLANK_VALUE } from "../play/blank-value";
import {
  guessBars,
  timeBars,
  timedRows,
  type StatBar,
  type StatRow,
} from "./stats-bars";

export function hasNoResults(stats: StatsResponse): boolean {
  return (
    TIMED_GAMES.every((game) => stats[game].solved === 0) &&
    stats.termo.solved === 0 &&
    stats.termo.distribution.every((count) => count === 0)
  );
}

export function gameStats(
  game: Game,
  stats: StatsResponse | undefined,
): { readonly rows: readonly StatRow[]; readonly bars: readonly StatBar[] } {
  if (game === "termo") {
    const block = stats?.termo;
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
  const block = stats?.[game];
  return { rows: timedRows(game, block), bars: timeBars(game, block) };
}
