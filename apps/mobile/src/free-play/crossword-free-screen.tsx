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

import { ClueRowSkeleton } from "../crossword/clue-panel";
import { cellBox, CrosswordSkeleton } from "../crossword/crossword-board";
import { CrosswordKeyboardSkeleton } from "../crossword/crossword-keyboard";
import { crosswordFit, CrosswordView } from "../crossword/crossword-view";
import { useBoardHaptics } from "../play/board-haptics";
import { EndingStage } from "../play/ending-stage";
import { PlayFrame } from "../play/play-frame";
import { generateCrosswordOffThread } from "./off-thread";
import { PendingBoard } from "./pending-board";
import { FreePlaySolvedCard } from "./solved-card";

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
      fit={crosswordFit(size)}
      cellBox={cellBox(size)}
      rows={
        <>
          <ClueRowSkeleton />
          <CrosswordKeyboardSkeleton />
        </>
      }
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
  useBoardHaptics(board.state);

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
      {(glowing) => (
        <PlayFrame
          game="crossword"
          choices={choices}
          state={{
            kind: "playing",
            readouts: {
              progress: messages.games.crossword.play.progressShort(
                board.filled,
                board.total,
              ),
              hint: crosswordHint(board),
              ...board.edits,
            },
          }}
        >
          <CrosswordView board={board} glowing={glowing} />
        </PlayFrame>
      )}
    </EndingStage>
  );
}
