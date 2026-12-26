import { crosswordHint } from "@miolos/play/crossword/hint";
import { useCrosswordPlay } from "@miolos/play/crossword/use-crossword-play";
import { messages } from "@miolos/play/i18n";

import { DailyBoard } from "../daily/daily-board";
import { DailyPending } from "../daily/daily-pending";
import type { DailyPuzzle } from "../daily/daily-puzzle";
import { DailyRoute } from "../daily/daily-route";
import { useDailyClaim } from "../daily/use-daily-claim";
import { BoardHaptics } from "../play/board-haptics";
import { crosswordPending, CrosswordView } from "./crossword-view";

const loading = <DailyPending {...crosswordPending(7)} />;

export function CrosswordDaily() {
  return (
    <DailyRoute game="crossword" loading={loading}>
      {(daily) => <CrosswordGame daily={daily} />}
    </DailyRoute>
  );
}

function CrosswordGame({
  daily,
}: {
  readonly daily: DailyPuzzle<"crossword">;
}) {
  const claim = useDailyClaim(daily.date, "crossword");
  const play = useCrosswordPlay(daily, claim !== undefined);
  const { state, elapsed, filled, total } = play;

  return (
    <DailyBoard
      game="crossword"
      claim={claim}
      state={state}
      loading={loading}
      haptics={<BoardHaptics state={state} />}
      elapsed={elapsed}
      readouts={{
        progress: messages.games.crossword.play.progressShort(filled, total),
        hint: crosswordHint(play),
        ...play.edits,
      }}
    >
      {(glowing) => <CrosswordView board={play} glowing={glowing} />}
    </DailyBoard>
  );
}
