"use client";

import type { QueensSize } from "@miolos/core";
import {
  DEFAULT_FREE_PLAY_LEVEL,
  type FreePlayLevel,
} from "@miolos/play/free-play/catalog";
import { levelChoice } from "@miolos/play/free-play/choice";
import {
  freeQueensSize,
  useFreeQueens,
  type FreeQueensDeps,
  type FreeQueensPuzzle,
} from "@miolos/play/free-play/use-free-queens";
import { queensReadouts } from "@miolos/play/queens/readouts";
import { useQueensBoard } from "@miolos/play/queens/use-queens-board";
import { useState } from "react";

import { BoardPanel, BoardPanelSkeleton } from "../queens/board-panel";
import styles from "../queens/queens-board.module.css";
import { EndingStage } from "../play/ending-stage";
import { FreePlayChrome } from "./chrome";
import { FreePlayErrorCard } from "./error-card";
import { GeneratingNote } from "./generating-note";
import { boardHost } from "./hosted-board";
import { FreePlaySolvedCard } from "./solved-card";

function useFreeQueensBoard(puzzle: FreeQueensPuzzle) {
  return useQueensBoard(puzzle.daily);
}

const useHostedQueens = boardHost(useFreeQueensBoard);

export function QueensFreeScreen({ deps }: { readonly deps?: FreeQueensDeps }) {
  const [level, setLevel] = useState<FreePlayLevel>(DEFAULT_FREE_PLAY_LEVEL);
  const { phase, regenerate } = useFreeQueens(level, deps);
  const { current, host } = useHostedQueens(phase);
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
            game="queens"
            choices={choices}
            onAgain={regenerate}
          />
        )}
      >
        <FreePlayChrome
          game="queens"
          choices={choices}
          pageModifier={styles.pageQueens ?? ""}
          state={
            board === undefined
              ? { kind: phase.kind === "failed" ? "error" : "generating" }
              : { kind: "playing", readouts: queensReadouts(board) }
          }
        >
          {board !== undefined ? (
            <BoardPanel board={board} />
          ) : phase.kind === "failed" ? (
            <FreePlayErrorCard onRetry={regenerate} />
          ) : (
            <GeneratingBoard size={freeQueensSize(level)} />
          )}
        </FreePlayChrome>
      </EndingStage>
    </>
  );
}

function GeneratingBoard({ size }: { readonly size: QueensSize }) {
  return (
    <BoardPanelSkeleton
      size={size}
      regions={Array.from({ length: size * size }, () => 0)}
      overlay={<GeneratingNote />}
    />
  );
}
