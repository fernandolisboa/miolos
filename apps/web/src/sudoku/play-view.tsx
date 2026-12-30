import type { SudokuTier } from "@miolos/games/sudoku";
import { messages } from "@miolos/play/i18n";
import { hintReadout } from "@miolos/play/play/hint-readout";
import type { ArchivePlayChrome } from "@miolos/play/play/types";
import { sudokuHintExplanation } from "@miolos/play/sudoku/hint";
import type { SudokuPlay } from "@miolos/play/sudoku/use-sudoku-play";

import { BoardCard } from "../play/board-card";
import { DailyPlayChrome } from "../play/daily-chrome";
import type { PlayChromeStat } from "../play/screen-chrome";
import { BoardSkeleton } from "./board";
import { BoardPanel } from "./board-panel";
import { KeypadSkeleton } from "./keypad";
import styles from "./sudoku-board.module.css";

const TOTAL_CELLS = 81;

const copy = messages.games.sudoku.play;

export function PlayView({
  play,
  archive,
}: {
  readonly play: SudokuPlay;
  readonly archive?: ArchivePlayChrome;
}) {
  const { state } = play;

  return (
    <DailyPlayChrome
      game="sudoku"
      pageModifier={styles.pageSudoku ?? ""}
      date={state.date}
      archive={archive}
      elapsedMs={play.elapsed}
      extraStat={levelStat(state.tier)}
      state={
        state.hydrated
          ? {
              kind: "playing",
              readouts: {
                progressShort: copy.progressShort(
                  copy.level(state.tier),
                  play.filled,
                  TOTAL_CELLS,
                ),
                progressLong: copy.progressLong(play.filled, TOTAL_CELLS),
                hint: hintReadout(
                  state.hint,
                  sudokuHintExplanation(state.hint.reason),
                  play,
                ),
                ...play.edits,
              },
            }
          : { kind: "skeleton" }
      }
    >
      {state.hydrated ? (
        <BoardPanel state={state} input={play} solution={play.solution} />
      ) : (
        <BoardCard placeholder below={<KeypadSkeleton />}>
          <BoardSkeleton />
        </BoardCard>
      )}
    </DailyPlayChrome>
  );
}

function levelStat(tier: SudokuTier): PlayChromeStat {
  return {
    label: copy.levelLabel,
    value: copy.level(tier),
    className: styles.levelCard ?? "",
  };
}
