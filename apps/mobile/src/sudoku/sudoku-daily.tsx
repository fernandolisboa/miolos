import type { DayGameState } from "@miolos/core";
import { messages } from "@miolos/play/i18n";
import { hintReadout } from "@miolos/play/play/hint-readout";
import { sudokuHintExplanation } from "@miolos/play/sudoku/hint";
import { useSudokuPlay } from "@miolos/play/sudoku/use-sudoku-play";

import { DailyBoard } from "../daily/daily-board";
import { DailyPending } from "../daily/daily-pending";
import type { DailyPuzzle } from "../daily/daily-puzzle";
import { DailyRoute, type Archivable } from "../daily/daily-route";
import { BoardHaptics } from "../play/board-haptics";
import { SudokuWell, sudokuPending } from "./sudoku-well";

const copy = messages.games.sudoku.play;

const loading = <DailyPending {...sudokuPending(false)} />;

export function SudokuDaily({ date }: Archivable) {
  return (
    <DailyRoute date={date} game="sudoku" loading={loading}>
      {(daily, claim) => <SudokuGame daily={daily} claim={claim} />}
    </DailyRoute>
  );
}

function SudokuGame({
  daily,
  claim,
}: {
  readonly daily: DailyPuzzle<"sudoku">;
  readonly claim: DayGameState | undefined;
}) {
  const play = useSudokuPlay(daily, claim !== undefined);
  const { state, elapsed, filled, solution } = play;
  const { hint } = state;

  return (
    <DailyBoard
      game="sudoku"
      claim={claim}
      state={state}
      loading={loading}
      haptics={<BoardHaptics state={state} />}
      elapsed={elapsed}
      readouts={{
        progress: copy.progressShort(
          copy.level(state.tier),
          filled,
          state.givens.length,
        ),
        hint: hintReadout(hint, sudokuHintExplanation(hint.reason), play),
        ...play.edits,
      }}
    >
      {(glowing) => (
        <SudokuWell
          state={state}
          input={play}
          solution={solution}
          glowing={glowing}
        />
      )}
    </DailyBoard>
  );
}
