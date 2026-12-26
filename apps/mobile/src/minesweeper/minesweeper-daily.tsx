import { DAILY_MINESWEEPER_SIZE, type DayGameState } from "@miolos/core";
import { minesweeperMessages } from "@miolos/play/minesweeper/messages";
import type { TapMode } from "@miolos/play/minesweeper/state";
import { useMinesweeperPlay } from "@miolos/play/minesweeper/use-minesweeper-play";
import { useState } from "react";

import { copy } from "../copy";
import { DailyBoard } from "../daily/daily-board";
import { DailyFrame } from "../daily/daily-frame";
import type { DailyPuzzle } from "../daily/daily-puzzle";
import { DailyRoute, type Archivable } from "../daily/daily-route";
import { FinishedMinefield } from "./minefield";
import { MinesweeperPending, MinesweeperWell } from "./minesweeper-well";
import { MinefieldHaptics } from "./use-minefield-haptics";

const FINISHED_WIDTH = 220;

const loading = (
  <DailyFrame game="minesweeper" state={{ kind: "loading" }}>
    <MinesweeperPending
      size={DAILY_MINESWEEPER_SIZE}
      note={copy.daily.loading}
    />
  </DailyFrame>
);

export function MinesweeperDaily({ date }: Archivable) {
  return (
    <DailyRoute
      date={date}
      game="minesweeper"
      loading={loading}
      rules={copy.minesweeper.rules}
    >
      {(daily, claim) => <MinesweeperGame daily={daily} claim={claim} />}
    </DailyRoute>
  );
}

function MinesweeperGame({
  daily,
  claim,
}: {
  readonly daily: DailyPuzzle<"minesweeper">;
  readonly claim: DayGameState | undefined;
}) {
  const play = useMinesweeperPlay(daily, claim !== undefined);
  const [mode, setMode] = useState<TapMode>("open");
  const { state, elapsed, minesLeft } = play;

  return (
    <DailyBoard
      game="minesweeper"
      claim={claim}
      state={state}
      loading={loading}
      haptics={<MinefieldHaptics game={state.game} />}
      elapsed={elapsed}
      figure={() => (
        <FinishedMinefield
          game={state.game}
          turned={false}
          room={FINISHED_WIDTH}
        />
      )}
      readouts={{
        progress: minesweeperMessages.progressShort(minesLeft),
        mistakesLeft: null,
        hint: null,
      }}
    >
      {(glowing) => (
        <MinesweeperWell
          game={state.game}
          mode={mode}
          onMode={setMode}
          moves={play}
          glowing={glowing}
        />
      )}
    </DailyBoard>
  );
}
