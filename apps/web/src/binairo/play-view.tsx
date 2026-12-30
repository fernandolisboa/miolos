import { binairoHintExplanation } from "@miolos/play/binairo/hint";
import type { BinairoPlay } from "@miolos/play/binairo/use-binairo-play";
import { messages } from "@miolos/play/i18n";
import { hintReadout } from "@miolos/play/play/hint-readout";
import type { ArchivePlayChrome } from "@miolos/play/play/types";

import { BoardCard } from "../play/board-card";
import { DailyPlayChrome } from "../play/daily-chrome";
import styles from "./binairo-screen.module.css";
import { BoardPanel } from "./board-panel";
import { ControlsSkeleton } from "./controls";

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
        <BoardCard placeholder below={<ControlsSkeleton />}>
          <div className={styles.grid}>
            {Array.from({ length: TOTAL_CELLS }, (_unused, index) => (
              <div
                key={index}
                className={`${styles.cell} ${styles.cellSkeleton}`}
              />
            ))}
          </div>
        </BoardCard>
      )}
    </DailyPlayChrome>
  );
}
