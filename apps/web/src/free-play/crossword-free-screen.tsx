"use client";

import type { CrosswordSize } from "@miolos/core";
import { sizeChoice } from "@miolos/play/free-play/choice";
import {
  useFreeCrossword,
  type FreeCrosswordDeps,
} from "@miolos/play/free-play/use-free-crossword";
import { useFreeCrosswordBoard } from "@miolos/play/free-play/use-free-crossword-board";
import { useState } from "react";

import {
  CrosswordBoardView,
  CrosswordSkeletonBody,
  crosswordReadouts,
} from "../crossword/board-view";
import { pageClassName } from "../crossword/size-classes";
import { EndingStage } from "../play/ending-stage";
import { FreePlayChrome } from "./chrome";
import { FreePlayErrorCard } from "./error-card";
import { GeneratingNote } from "./generating-note";
import { boardHost } from "./hosted-board";
import { FreePlaySolvedCard } from "./solved-card";

const useHostedCrossword = boardHost(useFreeCrosswordBoard);

export function CrosswordFreeScreen({
  deps,
}: {
  readonly deps?: FreeCrosswordDeps;
}) {
  const [size, setSize] = useState<CrosswordSize>(5);
  const { phase, regenerate } = useFreeCrossword(size, deps);
  const { current, host } = useHostedCrossword(phase);
  const board = current?.board;
  const choices = [sizeChoice(size, setSize)];

  return (
    <>
      {host}
      <EndingStage
        over={board?.state.status === "solved"}
        won
        ending={() => (
          <FreePlaySolvedCard
            game="crossword"
            choices={choices}
            onAgain={regenerate}
          />
        )}
      >
        <FreePlayChrome
          game="crossword"
          pageModifier={pageClassName(size)}
          choices={choices}
          state={
            board === undefined
              ? { kind: phase.kind === "failed" ? "error" : "generating" }
              : { kind: "playing", readouts: crosswordReadouts(board) }
          }
        >
          {board !== undefined ? (
            <CrosswordBoardView board={board} />
          ) : phase.kind === "failed" ? (
            <FreePlayErrorCard onRetry={regenerate} />
          ) : (
            <GeneratingBoard size={size} />
          )}
        </FreePlayChrome>
      </EndingStage>
    </>
  );
}

function GeneratingBoard({ size }: { readonly size: CrosswordSize }) {
  return <CrosswordSkeletonBody size={size} overlay={<GeneratingNote />} />;
}
