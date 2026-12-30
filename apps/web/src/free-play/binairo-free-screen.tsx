"use client";

import {
  DEFAULT_FREE_PLAY_LEVEL,
  type FreePlayLevel,
} from "@miolos/play/free-play/catalog";
import { levelChoice } from "@miolos/play/free-play/choice";
import {
  useFreeBinairo,
  type FreeBinairoDeps,
} from "@miolos/play/free-play/use-free-binairo";
import { useFreeBinairoBoard } from "@miolos/play/free-play/use-free-binairo-board";
import { messages } from "@miolos/play/i18n";
import { useState } from "react";

import boardStyles from "../binairo/binairo-screen.module.css";
import { BoardPanel } from "../binairo/board-panel";
import { ControlsSkeleton } from "../binairo/controls";
import { EndingStage } from "../play/ending-stage";
import { BoardCard } from "../play/board-card";
import { FreePlayChrome } from "./chrome";
import { FreePlayErrorCard } from "./error-card";
import { GeneratingNote } from "./generating-note";
import { boardHost } from "./hosted-board";
import { FreePlaySolvedCard } from "./solved-card";

const TOTAL_CELLS = 64;

const copy = messages.games.binairo.play;

const useHostedBinairo = boardHost(useFreeBinairoBoard);

export function BinairoFreeScreen({
  deps,
}: {
  readonly deps?: FreeBinairoDeps;
}) {
  const [level, setLevel] = useState<FreePlayLevel>(DEFAULT_FREE_PLAY_LEVEL);
  const { phase, regenerate } = useFreeBinairo(level, deps);
  const { current, host } = useHostedBinairo(phase);
  const board = current?.board;
  const choices = [levelChoice(level, setLevel)];

  return (
    <>
      {host}
      <EndingStage
        over={board?.state.status === "solved"}
        won
        ending={() => (
          <FreePlaySolvedCard
            game="binairo"
            choices={choices}
            onAgain={regenerate}
          />
        )}
      >
        <FreePlayChrome
          game="binairo"
          pageModifier={boardStyles.pageBinairo ?? ""}
          choices={choices}
          state={
            board === undefined
              ? { kind: phase.kind === "failed" ? "error" : "generating" }
              : {
                  kind: "playing",
                  readouts: {
                    progressShort: copy.progressShort(
                      board.filled,
                      board.total,
                    ),
                    progressLong: copy.progressLong(board.filled, board.total),
                    hint: board.hint,
                    ...board.controls.edits,
                  },
                }
          }
        >
          {board !== undefined ? (
            <BoardPanel state={board.state} controls={board.controls} />
          ) : phase.kind === "failed" ? (
            <FreePlayErrorCard onRetry={regenerate} />
          ) : (
            <GeneratingBoard />
          )}
        </FreePlayChrome>
      </EndingStage>
    </>
  );
}

function GeneratingBoard() {
  return (
    <BoardCard
      placeholder
      below={<ControlsSkeleton />}
      overlay={<GeneratingNote />}
    >
      <div className={boardStyles.grid}>
        {Array.from({ length: TOTAL_CELLS }, (_unused, index) => (
          <div
            key={index}
            className={`${boardStyles.cell} ${boardStyles.cellSkeleton}`}
          />
        ))}
      </div>
    </BoardCard>
  );
}
