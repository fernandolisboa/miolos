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

import { BoardWell } from "../play/board-well";
import { cellBox, QueensBoard, QueensSkeleton } from "../queens/queens-board";
import { FreeBoard } from "./free-board";
import { generateQueensOffThread } from "./off-thread";
import { PendingBoard } from "./pending-board";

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

  return (
    <FreeBoard
      game="queens"
      choices={choices}
      state={state}
      readouts={{ ...readouts, progress: progressShort }}
      onNext={onNext}
    >
      {(glowing) => (
        <BoardWell game="queens" cellBox={cellBox(state.size)}>
          {(side) => (
            <QueensBoard board={board} side={side} glowing={glowing} />
          )}
        </BoardWell>
      )}
    </FreeBoard>
  );
}
