import type { CrosswordSize } from "@miolos/core";
import { crosswordHint } from "@miolos/play/crossword/hint";
import { sizeChoice, type Choice } from "@miolos/play/free-play/choice";
import {
  useFreeCrossword,
  type FreeCrosswordDeps,
  type FreeCrosswordPuzzle,
} from "@miolos/play/free-play/use-free-crossword";
import { useFreeCrosswordBoard } from "@miolos/play/free-play/use-free-crossword-board";
import { boardKey } from "@miolos/play/free-play/use-free-generation";
import { messages } from "@miolos/play/i18n";
import { useState } from "react";

import { CrosswordSkeleton } from "../crossword/crossword-board";
import {
  CrosswordRowsSkeleton,
  CrosswordView,
} from "../crossword/crossword-view";
import { cellBox, crosswordLayout } from "../crossword/layout";
import { FreeBoard } from "./free-board";
import { generateCrosswordOffThread } from "./off-thread";
import { PendingBoard } from "./pending-board";

const OFF_THREAD: FreeCrosswordDeps = { generate: generateCrosswordOffThread };

export function CrosswordFreeScreen({
  deps = OFF_THREAD,
}: {
  readonly deps?: FreeCrosswordDeps;
}) {
  const [size, setSize] = useState<CrosswordSize>(5);
  const { phase, regenerate } = useFreeCrossword(size, deps);
  const choices = [sizeChoice(size, setSize)];

  if (phase.kind === "ready") {
    return (
      <CrosswordFreeBoard
        key={boardKey(phase)}
        choices={choices}
        puzzle={phase.puzzle}
        onNext={regenerate}
      />
    );
  }

  return (
    <PendingBoard
      game="crossword"
      choices={choices}
      failed={phase.kind === "failed"}
      onRetry={regenerate}
      fit={crosswordLayout(size).fit}
      cellBox={cellBox(size)}
      rows={<CrosswordRowsSkeleton />}
    >
      {(side) => <CrosswordSkeleton side={side} size={size} />}
    </PendingBoard>
  );
}

function CrosswordFreeBoard({
  choices,
  puzzle,
  onNext,
}: {
  readonly choices: readonly Choice[];
  readonly puzzle: FreeCrosswordPuzzle;
  readonly onNext: () => void;
}) {
  const board = useFreeCrosswordBoard(puzzle);

  return (
    <FreeBoard
      game="crossword"
      choices={choices}
      state={board.state}
      readouts={{
        progress: messages.games.crossword.play.progressShort(
          board.filled,
          board.total,
        ),
        hint: crosswordHint(board),
        ...board.edits,
      }}
      onNext={onNext}
    >
      {(glowing) => <CrosswordView board={board} glowing={glowing} />}
    </FreeBoard>
  );
}
