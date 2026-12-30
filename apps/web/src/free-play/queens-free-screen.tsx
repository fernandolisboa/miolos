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
import { FreeBoardFrame } from "./board-frame";
import { GeneratingNote } from "./generating-note";
import { boardHost } from "./hosted-board";
import { FreePlaySolvedCard } from "./solved-card";

function useFreeQueensBoard(puzzle: FreeQueensPuzzle) {
  return useQueensBoard(puzzle.daily);
}

const useHostedQueens = boardHost(useFreeQueensBoard);

export function QueensFreeScreen({ deps }: { readonly deps?: FreeQueensDeps }) {
  const [level, setLevel] = useState<FreePlayLevel>(DEFAULT_FREE_PLAY_LEVEL);
  const generation = useFreeQueens(level, deps);
  const { current, host } = useHostedQueens(generation.phase);
  const board = current?.board;
  const choices = [levelChoice(level, setLevel)];

  return (
    <>
      {host}
      <FreeBoardFrame
        game="queens"
        choices={choices}
        pageModifier={styles.pageQueens ?? ""}
        generation={generation}
        readouts={board === undefined ? null : queensReadouts(board)}
        over={board?.state.status === "solved"}
        ending={() => (
          <FreePlaySolvedCard
            game="queens"
            choices={choices}
            onAgain={generation.regenerate}
          />
        )}
        skeleton={<GeneratingBoard size={freeQueensSize(level)} />}
      >
        {board && <BoardPanel board={board} />}
      </FreeBoardFrame>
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
