import { queensReadouts } from "@miolos/play/queens/readouts";
import { useQueensPlay } from "@miolos/play/queens/use-queens-play";

import { DailyBoard } from "../daily/daily-board";
import { DailyPending } from "../daily/daily-pending";
import type { DailyPuzzle } from "../daily/daily-puzzle";
import { DailyRoute } from "../daily/daily-route";
import { useDailyClaim } from "../daily/use-daily-claim";
import { BoardHaptics } from "../play/board-haptics";
import { QueensWell, queensPending } from "./queens-well";

const loading = <DailyPending {...queensPending(8)} />;

export function QueensDaily() {
  return (
    <DailyRoute game="queens" loading={loading}>
      {(daily) => <QueensGame daily={daily} />}
    </DailyRoute>
  );
}

function QueensGame({ daily }: { readonly daily: DailyPuzzle<"queens"> }) {
  const claim = useDailyClaim(daily.date, "queens");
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
