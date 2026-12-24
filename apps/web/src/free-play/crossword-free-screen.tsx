"use client";

import type { CrosswordSize } from "@miolos/core";
import { sizeChoice } from "@miolos/play/free-play/choice";
import {
  useFreeCrossword,
  type FreeCrosswordDeps,
  type FreeCrosswordPuzzle,
} from "@miolos/play/free-play/use-free-crossword";
import { useFreeCrosswordBoard } from "@miolos/play/free-play/use-free-crossword-board";
import { boardKey } from "@miolos/play/free-play/use-free-generation";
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
import { FreePlaySolvedCard } from "./solved-card";

export function CrosswordFreeScreen({
  deps,
}: {
  readonly deps?: FreeCrosswordDeps;
}) {
  const [size, setSize] = useState<CrosswordSize>(5);
  const { phase, regenerate } = useFreeCrossword(size, deps);

  if (phase.kind === "ready") {
    return (
      <CrosswordFreeBoard
        key={boardKey(phase)}
        size={size}
        onSizeChange={setSize}
        puzzle={phase.puzzle}
        onNext={regenerate}
      />
    );
  }

  return (
    <FreePlayChrome
      game="crossword"
      pageModifier={pageClassName(size)}
      choices={[sizeChoice(size, setSize)]}
      state={{ kind: phase.kind === "failed" ? "error" : "generating" }}
    >
      {phase.kind === "failed" ? (
        <FreePlayErrorCard onRetry={regenerate} />
      ) : (
        <GeneratingBoard size={size} />
      )}
    </FreePlayChrome>
  );
}

function CrosswordFreeBoard({
  size,
  onSizeChange,
  puzzle,
  onNext,
}: {
  readonly size: CrosswordSize;
  readonly onSizeChange: (size: CrosswordSize) => void;
  readonly puzzle: FreeCrosswordPuzzle;
  readonly onNext: () => void;
}) {
  const board = useFreeCrosswordBoard(puzzle);

  const choices = [sizeChoice(size, onSizeChange)];

  return (
    <EndingStage
      over={board.state.status === "solved"}
      won
      ending={() => (
        <FreePlaySolvedCard
          game="crossword"
          choices={choices}
          onAgain={onNext}
        />
      )}
    >
      <FreePlayChrome
        game="crossword"
        pageModifier={pageClassName(size)}
        choices={choices}
        state={{ kind: "playing", readouts: crosswordReadouts(board) }}
      >
        <CrosswordBoardView board={board} />
      </FreePlayChrome>
    </EndingStage>
  );
}

function GeneratingBoard({ size }: { readonly size: CrosswordSize }) {
  return <CrosswordSkeletonBody size={size} overlay={<GeneratingNote />} />;
}
