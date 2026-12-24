import {
  DEFAULT_FREE_PLAY_LEVEL,
  type FreePlayLevel,
} from "@miolos/play/free-play/catalog";
import { levelChoice, type Choice } from "@miolos/play/free-play/choice";
import { boardKey } from "@miolos/play/free-play/use-free-generation";
import {
  freeQueensSize,
  useFreeQueens,
  type FreeQueensDeps,
  type FreeQueensPuzzle,
} from "@miolos/play/free-play/use-free-queens";
import { queensReadouts } from "@miolos/play/queens/readouts";
import { useQueensBoard } from "@miolos/play/queens/use-queens-board";
import { useState } from "react";

import { useBoardHaptics } from "../play/board-haptics";
import { BoardWell } from "../play/board-well";
import { EndingStage } from "../play/ending-stage";
import { PlayFrame } from "../play/play-frame";
import { cellBox, QueensBoard, QueensSkeleton } from "../queens/queens-board";
import { generateQueensOffThread } from "./off-thread";
import { PendingBoard } from "./pending-board";
import { FreePlaySolvedCard } from "./solved-card";

const OFF_THREAD: FreeQueensDeps = { generate: generateQueensOffThread };

export function QueensFreeScreen({
  deps = OFF_THREAD,
}: {
  readonly deps?: FreeQueensDeps;
}) {
  const [level, setLevel] = useState<FreePlayLevel>(DEFAULT_FREE_PLAY_LEVEL);
  const { phase, regenerate } = useFreeQueens(level, deps);
  const choices = [levelChoice(level, setLevel)];

  if (phase.kind === "ready") {
    return (
      <QueensFreeBoard
        key={boardKey(phase)}
        choices={choices}
        puzzle={phase.puzzle}
        onNext={regenerate}
      />
    );
  }

  const size = freeQueensSize(level);
  return (
    <PendingBoard
      game="queens"
      choices={choices}
      failed={phase.kind === "failed"}
      onRetry={regenerate}
      below={null}
      belowHeight={0}
      cellBox={cellBox(size)}
    >
      {(side) => <QueensSkeleton size={size} side={side} />}
    </PendingBoard>
  );
}

function QueensFreeBoard({
  choices,
  puzzle,
  onNext,
}: {
  readonly choices: readonly Choice[];
  readonly puzzle: FreeQueensPuzzle;
  readonly onNext: () => void;
}) {
  const board = useQueensBoard(puzzle.daily);
  const { state } = board;
  const { progressShort, ...readouts } = queensReadouts(board);
  useBoardHaptics(state);

  return (
    <EndingStage
      over={state.status === "solved"}
      won
      ending={() => (
        <FreePlaySolvedCard game="queens" choices={choices} onAgain={onNext} />
      )}
    >
      {(glowing) => (
        <PlayFrame
          game="queens"
          choices={choices}
          state={{
            kind: "playing",
            readouts: { ...readouts, progress: progressShort },
          }}
        >
          <BoardWell
            game="queens"
            below={null}
            belowHeight={0}
            cellBox={cellBox(state.size)}
          >
            {(side) => (
              <QueensBoard board={board} side={side} glowing={glowing} />
            )}
          </BoardWell>
        </PlayFrame>
      )}
    </EndingStage>
  );
}
