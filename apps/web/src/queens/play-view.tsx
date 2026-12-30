import type { QueensSize } from "@miolos/core";
import { messages } from "@miolos/play/i18n";
import type { ArchivePlayChrome } from "@miolos/play/play/types";
import { queensReadouts } from "@miolos/play/queens/readouts";
import type { QueensPlay } from "@miolos/play/queens/use-queens-play";

import { DailyPlayChrome } from "../play/daily-chrome";
import type { PlayChromeStat } from "../play/screen-chrome";
import { BoardPanel, BoardPanelSkeleton } from "./board-panel";
import styles from "./queens-board.module.css";

const copy = messages.games.queens.play;

export function PlayView({
  play,
  archive,
}: {
  readonly play: QueensPlay;
  readonly archive?: ArchivePlayChrome;
}) {
  const { state } = play;

  return (
    <DailyPlayChrome
      game="queens"
      pageModifier={styles.pageQueens ?? ""}
      date={state.date}
      archive={archive}
      elapsedMs={play.elapsed}
      extraStat={sizeStat(state.size)}
      state={
        state.hydrated
          ? { kind: "playing", readouts: queensReadouts(play) }
          : { kind: "skeleton" }
      }
    >
      {state.hydrated ? (
        <BoardPanel board={play} />
      ) : (
        <BoardPanelSkeleton size={state.size} regions={state.regions} />
      )}
    </DailyPlayChrome>
  );
}

function sizeStat(size: QueensSize): PlayChromeStat {
  return {
    label: copy.sizeLabel,
    value: copy.size(size),
    className: styles.sizeCard ?? "",
  };
}
