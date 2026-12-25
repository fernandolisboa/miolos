import { messages } from "@miolos/play/i18n";
import { hintReadout } from "@miolos/play/play/hint-readout";
import { sudokuHintExplanation } from "@miolos/play/sudoku/hint";
import { useSudokuPlay } from "@miolos/play/sudoku/use-sudoku-play";

import { DailyBoard } from "../daily/daily-board";
import { DailyPending } from "../daily/daily-pending";
import type { DailyPuzzle } from "../daily/daily-puzzle";
import { DailyRoute } from "../daily/daily-route";
import { useDailyClaim } from "../daily/use-daily-claim";
import { BoardHaptics } from "../play/board-haptics";
import { SudokuWell, sudokuPending } from "./sudoku-well";

const copy = messages.games.sudoku.play;

const loading = <DailyPending {...sudokuPending(false)} />;

export function SudokuDaily() {
  return (
    <DailyRoute game="sudoku" loading={loading}>
      {(daily) => <SudokuGame daily={daily} />}
    </DailyRoute>
  );
}

function SudokuGame({ daily }: { readonly daily: DailyPuzzle<"sudoku"> }) {
  const claim = useDailyClaim(daily.date, "sudoku");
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
