import type { DayGameState } from "@miolos/core";
import { queensReadouts } from "@miolos/play/queens/readouts";
import { useQueensPlay } from "@miolos/play/queens/use-queens-play";

import { DailyBoard } from "../daily/daily-board";
import { DailyPending } from "../daily/daily-pending";
import type { DailyPuzzle } from "../daily/daily-puzzle";
import { DailyRoute, type Archivable } from "../daily/daily-route";
import { BoardHaptics } from "../play/board-haptics";
import { QueensWell, queensPending } from "./queens-well";

const loading = <DailyPending {...queensPending(8)} />;

export function QueensDaily({ date }: Archivable) {
  return (
    <DailyRoute date={date} game="queens" loading={loading}>
      {(daily, claim) => <QueensGame daily={daily} claim={claim} />}
    </DailyRoute>
  );
}

function QueensGame({
  daily,
  claim,
}: {
  readonly daily: DailyPuzzle<"queens">;
  readonly claim: DayGameState | undefined;
}) {
  const play = useQueensPlay(daily, claim !== undefined);
  const { state, elapsed } = play;
  const { progressShort, ...readouts } = queensReadouts(play);

  return (
    <DailyBoard
      game="queens"
      claim={claim}
      state={state}
      loading={loading}
      haptics={<BoardHaptics state={state} />}
      elapsed={elapsed}
      readouts={{ ...readouts, progress: progressShort }}
    >
      {(glowing) => <QueensWell board={play} glowing={glowing} />}
    </DailyBoard>
  );
}
