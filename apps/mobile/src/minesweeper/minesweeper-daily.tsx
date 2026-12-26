import { DAILY_MINESWEEPER_SIZE } from "@miolos/core";
import { minesweeperMessages } from "@miolos/play/minesweeper/messages";
import type { TapMode } from "@miolos/play/minesweeper/state";
import { useMinesweeperPlay } from "@miolos/play/minesweeper/use-minesweeper-play";
import { spacing } from "@miolos/ui/tokens";
import { useState } from "react";
import { useWindowDimensions } from "react-native";

import { copy } from "../copy";
import { DailyBoard } from "../daily/daily-board";
import { DailyFrame } from "../daily/daily-frame";
import type { DailyPuzzle } from "../daily/daily-puzzle";
import { DailyRoute } from "../daily/daily-route";
import { useDailyClaim } from "../daily/use-daily-claim";
import { FinishedMinefield } from "./minefield";
import { MinesweeperPending, MinesweeperWell } from "./minesweeper-well";
import { MinefieldHaptics } from "./use-minefield-haptics";

// The page's margin and the card's padding and border, both sides.
const CARD_INSET = 2 * (spacing[5] + 22 + 1);

const loading = (
  <DailyFrame game="minesweeper" state={{ kind: "loading" }}>
    <MinesweeperPending
      size={DAILY_MINESWEEPER_SIZE}
      note={copy.daily.loading}
    />
  </DailyFrame>
);

export function MinesweeperDaily() {
  return (
    <DailyRoute
      game="minesweeper"
      loading={loading}
      rules={copy.minesweeper.rules}
    >
      {(daily) => <MinesweeperGame daily={daily} />}
    </DailyRoute>
  );
}

function MinesweeperGame({
  daily,
}: {
  readonly daily: DailyPuzzle<"minesweeper">;
}) {
  const claim = useDailyClaim(daily.date, "minesweeper");
  const play = useMinesweeperPlay(daily, claim !== undefined);
  const [mode, setMode] = useState<TapMode>("open");
  const { state, elapsed, minesLeft } = play;
  const { width } = useWindowDimensions();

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
          room={width - CARD_INSET}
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
