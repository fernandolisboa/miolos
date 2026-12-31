"use client";

import type { DailyMinesweeperResponse } from "@miolos/core";
import { useDailyClaim } from "@miolos/play/day/use-daily-claim";
import { messages } from "@miolos/play/i18n";
import { useMinesweeperPlay } from "@miolos/play/minesweeper/use-minesweeper-play";

import {
  ConclusionChunkFallback,
  resilientConclusion,
} from "../play/conclusion-lazy";
import { DailyScreen } from "../play/daily-screen";
import { PlayView } from "./play-view";

const {
  Conclusion: MinesweeperConclusion,
  preload: preloadMinesweeperConclusion,
} = resilientConclusion(
  async () => (await import("./minesweeper-conclusion")).MinesweeperConclusion,
  (props) => (
    <ConclusionChunkFallback
      copy={messages.games.minesweeper.conclusion}
      stamp={props.live?.status === "lost" ? undefined : props.result}
    />
  ),
);

export function MinesweeperScreen({
  daily,
}: {
  readonly daily: DailyMinesweeperResponse;
}) {
  const claim = useDailyClaim(daily.date, "minesweeper");
  const play = useMinesweeperPlay(daily, claim !== undefined);

  return (
    <DailyScreen
      game="minesweeper"
      claim={claim}
      state={play.state}
      conclusion={{
        render: () => (
          <MinesweeperConclusion
            daily={daily}
            result={{ elapsedMs: play.elapsed, hintsUsed: 0 }}
            live={play.state.game}
          />
        ),
        preload: preloadMinesweeperConclusion,
      }}
      view={<PlayView play={play} />}
    />
  );
}
