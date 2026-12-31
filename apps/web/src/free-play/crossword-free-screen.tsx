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
import { FreeBoardFrame } from "./board-frame";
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
  const generation = useFreeCrossword(size, deps);
  const { current, host } = useHostedCrossword(generation.phase);
  const board = current?.board;
  const sizes = sizeChoice(size, setSize);
  const choices = [
    {
      ...sizes,
      options: sizes.options.map((option) => ({
        ...option,
        aria: `${sizes.label}: ${option.label}`,
      })),
    },
  ];

  return (
    <>
      {host}
      <FreeBoardFrame
        game="crossword"
        pageModifier={pageClassName(size)}
        choices={choices}
        generation={generation}
        readouts={board === undefined ? null : crosswordReadouts(board)}
        over={board?.state.status === "solved"}
        ending={() => (
          <FreePlaySolvedCard
            game="crossword"
            choices={choices}
            onAgain={generation.regenerate}
          />
        )}
        skeleton={<GeneratingBoard size={size} />}
      >
        {board && <CrosswordBoardView board={board} />}
      </FreeBoardFrame>
    </>
  );
}

function GeneratingBoard({ size }: { readonly size: CrosswordSize }) {
  return <CrosswordSkeletonBody size={size} overlay={<GeneratingNote />} />;
}
