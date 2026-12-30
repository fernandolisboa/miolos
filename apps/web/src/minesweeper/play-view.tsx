import { DAILY_MINESWEEPER_SIZE } from "@miolos/core";
import { minesweeperMessages } from "@miolos/play/minesweeper/messages";
import type { TapMode } from "@miolos/play/minesweeper/state";
import type { MinesweeperDailyPlay } from "@miolos/play/minesweeper/use-minesweeper-play";
import type { ArchivePlayChrome } from "@miolos/play/play/types";
import { useState } from "react";

import { BoardCard } from "../play/board-card";
import { DailyPlayChrome } from "../play/daily-chrome";
import { Minefield, MinefieldSkeleton } from "./minefield";
import minefield from "./minefield.module.css";
import { TapModeToggle } from "./tap-mode";

const copy = minesweeperMessages;

const PAGE = `${minefield.pageMinefield ?? ""} ${minefield.pageDaily ?? ""}`;

export function PlayView({
  play,
  archive,
}: {
  readonly play: MinesweeperDailyPlay;
  readonly archive?: ArchivePlayChrome;
}) {
  const [tapMode, setTapMode] = useState<TapMode>("open");
  const { state } = play;

  return (
    <DailyPlayChrome
      game="minesweeper"
      pageModifier={PAGE}
      date={state.date}
      archive={archive}
      elapsedMs={play.elapsed}
      extraStat={null}
      state={
        state.hydrated
          ? {
              kind: "playing",
              readouts: {
                progressShort: copy.progressShort(play.minesLeft),
                progressLong: copy.progressLong(play.minesLeft),
                hint: null,
              },
            }
          : { kind: "skeleton" }
      }
    >
      {state.hydrated ? (
        <>
          <BoardCard>
            <Minefield
              game={state.game}
              sizeClass={minefield.daily}
              tapMode={tapMode}
              onActivate={play.activate}
              onMark={play.mark}
              onChord={play.chord}
            />
          </BoardCard>
          <TapModeToggle mode={tapMode} onChange={setTapMode} />
        </>
      ) : (
        <BoardCard placeholder>
          <MinefieldSkeleton
            cells={DAILY_MINESWEEPER_SIZE.rows * DAILY_MINESWEEPER_SIZE.columns}
            sizeClass={minefield.daily}
          />
        </BoardCard>
      )}
    </DailyPlayChrome>
  );
}
