import type { DayGameState } from "@miolos/core";
import { crosswordHint } from "@miolos/play/crossword/hint";
import { useCrosswordPlay } from "@miolos/play/crossword/use-crossword-play";
import { messages } from "@miolos/play/i18n";

import { DailyBoard } from "../daily/daily-board";
import { DailyPending } from "../daily/daily-pending";
import type { DailyPuzzle } from "../daily/daily-puzzle";
import { DailyRoute, type Archivable } from "../daily/daily-route";
import { BoardHaptics } from "../play/board-haptics";
import { crosswordPending, CrosswordView } from "./crossword-view";

const loading = <DailyPending {...crosswordPending(7)} />;

export function CrosswordDaily({ date }: Archivable) {
  return (
    <DailyRoute date={date} game="crossword" loading={loading}>
      {(daily, claim) => <CrosswordGame daily={daily} claim={claim} />}
    </DailyRoute>
  );
}

function CrosswordGame({
  daily,
  claim,
}: {
  readonly daily: DailyPuzzle<"crossword">;
  readonly claim: DayGameState | undefined;
}) {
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
