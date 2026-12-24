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
      clock={{ elapsedMs: play.elapsed }}
      extraStat={sizeStat(state.size)}
      state={{
        kind: "playing",
        readouts: queensReadouts(play),
      }}
    >
      <BoardPanel board={play} />
    </DailyPlayChrome>
  );
}

export function PlaySkeleton({
  date,
  size,
  regions,
  archive,
}: {
  readonly date: string;
  readonly size: QueensSize;
  readonly regions: readonly number[];
  readonly archive?: ArchivePlayChrome;
}) {
  return (
    <DailyPlayChrome
      game="queens"
      pageModifier={styles.pageQueens ?? ""}
      date={date}
      archive={archive}
      clock="blank"
      extraStat={sizeStat(size)}
      state={{ kind: "skeleton" }}
    >
      <BoardPanelSkeleton size={size} regions={regions} />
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
