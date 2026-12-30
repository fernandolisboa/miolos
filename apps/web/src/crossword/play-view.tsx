import type { CrosswordPlay } from "@miolos/play/crossword/use-crossword-play";
import type { ArchivePlayChrome } from "@miolos/play/play/types";

import { DailyPlayChrome } from "../play/daily-chrome";
import {
  CrosswordBoardView,
  CrosswordSkeletonBody,
  crosswordReadouts,
} from "./board-view";
import { pageClassName } from "./size-classes";

export function PlayView({
  play,
  archive,
}: {
  readonly play: CrosswordPlay;
  readonly archive?: ArchivePlayChrome;
}) {
  return (
    <DailyPlayChrome
      game="crossword"
      pageModifier={pageClassName(play.state.size)}
      date={play.state.date}
      archive={archive}
      elapsedMs={play.elapsed}
      extraStat={null}
      state={
        play.state.hydrated
          ? { kind: "playing", readouts: crosswordReadouts(play) }
          : { kind: "skeleton" }
      }
    >
      {play.state.hydrated ? (
        <CrosswordBoardView board={play} />
      ) : (
        <CrosswordSkeletonBody size={play.state.size} />
      )}
    </DailyPlayChrome>
  );
}
