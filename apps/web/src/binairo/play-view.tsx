import { binairoHintExplanation } from "@miolos/play/binairo/hint";
import type { BinairoPlay } from "@miolos/play/binairo/use-binairo-play";
import { messages } from "@miolos/play/i18n";
import { hintReadout } from "@miolos/play/play/hint-readout";
import type { ArchivePlayChrome } from "@miolos/play/play/types";

import { DailyPlayChrome } from "../play/daily-chrome";
import styles from "./binairo-screen.module.css";
import { BoardPanel, BoardPanelSkeleton } from "./board-panel";

const TOTAL_CELLS = 64;

const copy = messages.games.binairo.play;

export function PlayView({
  play,
  archive,
}: {
  readonly play: BinairoPlay;
  readonly archive?: ArchivePlayChrome;
}) {
  const { state } = play;

  return (
    <DailyPlayChrome
      game="binairo"
      pageModifier={styles.pageBinairo ?? ""}
      date={state.date}
      archive={archive}
      elapsedMs={play.elapsed}
      extraStat={null}
      state={
        state.hydrated
          ? {
              kind: "playing",
              readouts: {
                progressShort: copy.progressShort(play.filled, TOTAL_CELLS),
                progressLong: copy.progressLong(play.filled, TOTAL_CELLS),
                hint: hintReadout(
                  state.hint,
                  binairoHintExplanation(state.hint.reason),
                  play,
                ),
                ...play.edits,
              },
            }
          : { kind: "skeleton" }
      }
    >
      {state.hydrated ? (
        <BoardPanel state={state} controls={play} />
      ) : (
        <BoardPanelSkeleton />
      )}
    </DailyPlayChrome>
  );
}
