"use client";

import type { MinesweeperSize } from "@miolos/games/minesweeper";
import { bestTimeLine } from "@miolos/play/free-play/best-time-line";
import { minesweeperLevelChoice } from "@miolos/play/free-play/minesweeper-choice";
import type { BestTime } from "@miolos/play/free-play/minesweeper-store";
import {
  useFreeMinesweeper,
  type MinesweeperDeps,
} from "@miolos/play/free-play/use-free-minesweeper";
import { messages } from "@miolos/play/i18n";
import { minesweeperMessages } from "@miolos/play/minesweeper/messages";
import type {
  MinesweeperFreeLevel,
  TapMode,
} from "@miolos/play/minesweeper/state";
import { useState, type ReactNode } from "react";

import { EdgeCue } from "../minesweeper/edge-cue";
import { FinishedMinefield } from "../minesweeper/finished-minefield";
import { Minefield } from "../minesweeper/minefield";
import minefield from "../minesweeper/minefield.module.css";
import { TapModeToggle } from "../minesweeper/tap-mode";
import { BoardCard } from "../play/board-card";
import { EndingStage } from "../play/ending-stage";
import { TimerReadout } from "../play/timer-readout";
import { FreePlayChrome } from "./chrome";
import { MinesweeperSizeForm } from "./minesweeper-size-form";
import styles from "./minesweeper-free.module.css";
import { FreePlaySolvedCard } from "./solved-card";

const LEVEL_CLASSES: Readonly<
  Record<
    MinesweeperFreeLevel,
    { readonly page: string | undefined; readonly field: string | undefined }
  >
> = {
  beginner: { page: minefield.pageBeginner, field: minefield.beginner },
  intermediate: {
    page: minefield.pageIntermediate,
    field: minefield.intermediate,
  },
  expert: { page: minefield.pageExpert, field: minefield.expert },
  custom: { page: undefined, field: undefined },
};

function SizeVars({
  level,
  size,
  children,
}: {
  readonly level: MinesweeperFreeLevel;
  readonly size: MinesweeperSize;
  readonly children: ReactNode;
}) {
  if (level !== "custom") {
    return children;
  }
  return (
    <div
      className={minefield.customSize}
      style={{ "--rows": size.rows, "--columns": size.columns }}
    >
      {children}
    </div>
  );
}

function BestTimeLine({ bestTime }: { readonly bestTime: BestTime | null }) {
  const line = bestTimeLine(bestTime);
  if (line === null) {
    return null;
  }
  return (
    <p className={line.isNew ? styles.bestTimeNew : styles.bestTime}>
      {line.text}
    </p>
  );
}

export function MinesweeperFreeScreen({
  deps,
}: {
  readonly deps?: MinesweeperDeps;
}) {
  const mines = useFreeMinesweeper(deps);
  const [tapMode, setTapMode] = useState<TapMode>("open");
  const { game, level, seed } = mines.play;
  const { rows, columns } = game.size;
  const classes = LEVEL_CLASSES[level];
  const choices = [minesweeperLevelChoice(level, mines.chooseLevel)];

  return (
    <EndingStage
      over={game.status === "won" || game.status === "lost"}
      won={game.status === "won"}
      ending={() => (
        <FreePlaySolvedCard
          game="minesweeper"
          choices={choices}
          lost={game.status === "lost"}
          onAgain={mines.newGame}
          picture={
            <div className={minefield.finishedField}>
              <SizeVars level={level} size={game.size}>
                <FinishedMinefield game={game} sizeClass={classes.field} />
              </SizeVars>
              <TimerReadout
                className={minefield.finishedTime}
                elapsedMs={mines.elapsedMs}
              />
              <BestTimeLine bestTime={mines.bestTime} />
            </div>
          }
        />
      )}
    >
      <FreePlayChrome
        game="minesweeper"
        choices={choices}
        clock={{ elapsedMs: mines.elapsedMs }}
        pageModifier={`${minefield.pageMinefield ?? ""} ${classes.page ?? ""}`}
        state={{
          kind: "playing",
          readouts: {
            progressShort: minesweeperMessages.progressShort(mines.minesLeft),
            progressLong: minesweeperMessages.progressLong(mines.minesLeft),
            hint: null,
            onReset: game.status === "ready" ? null : mines.newGame,
            resetCopy: messages.games.minesweeper.play.reset,
          },
        }}
      >
        {level === "custom" && (
          <MinesweeperSizeForm size={game.size} onPlay={mines.playCustom} />
        )}
        <SizeVars level={level} size={game.size}>
          <EdgeCue>
            <BoardCard>
              <Minefield
                key={`${String(rows)}×${String(columns)}×${String(game.size.mines)}:${String(seed)}`}
                game={game}
                sizeClass={classes.field}
                tapMode={tapMode}
                onActivate={mines.activate}
                onMark={mines.mark}
                onChord={mines.chord}
              />
            </BoardCard>
          </EdgeCue>
        </SizeVars>
        <TapModeToggle mode={tapMode} onChange={setTapMode} />
      </FreePlayChrome>
    </EndingStage>
  );
}
