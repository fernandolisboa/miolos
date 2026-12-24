"use client";

import type { QueensSize } from "@miolos/core";
import { QUEENS_WEEKDAY_CRITERIA } from "@miolos/games/queens";
import {
  DEFAULT_FREE_PLAY_LEVEL,
  LEVEL_WEEKDAYS,
  type FreePlayLevel,
} from "@miolos/play/free-play/catalog";
import { levelChoice } from "@miolos/play/free-play/choice";
import {
  useFreeQueens,
  type FreeQueensDeps,
  type FreeQueensPuzzle,
} from "@miolos/play/free-play/use-free-queens";
import { boardKey } from "@miolos/play/free-play/use-free-generation";
import { useQueensBoard } from "@miolos/play/queens/use-queens-board";
import { useState } from "react";

import {
  BoardPanel,
  BoardPanelSkeleton,
  queensReadouts,
} from "../queens/board-panel";
import styles from "../queens/queens-board.module.css";
import { EndingStage } from "../play/ending-stage";
import { FreePlayChrome } from "./chrome";
import { FreePlayErrorCard } from "./error-card";
import { GeneratingNote } from "./generating-note";
import { FreePlaySolvedCard } from "./solved-card";

export function QueensFreeScreen({ deps }: { readonly deps?: FreeQueensDeps }) {
  const [level, setLevel] = useState<FreePlayLevel>(DEFAULT_FREE_PLAY_LEVEL);
  const { phase, regenerate } = useFreeQueens(level, deps);

  if (phase.kind === "ready") {
    return (
      <QueensFreeBoard
        key={boardKey(phase)}
        level={level}
        onLevelChange={setLevel}
        puzzle={phase.puzzle}
        onNext={regenerate}
      />
    );
  }

  return (
    <FreePlayChrome
      game="queens"
      choices={[levelChoice(level, setLevel)]}
      state={{ kind: phase.kind === "failed" ? "error" : "generating" }}
      pageModifier={styles.pageQueens ?? ""}
    >
      {phase.kind === "failed" ? (
        <FreePlayErrorCard onRetry={regenerate} />
      ) : (
        <GeneratingBoard
          size={QUEENS_WEEKDAY_CRITERIA[LEVEL_WEEKDAYS[level]].size}
        />
      )}
    </FreePlayChrome>
  );
}

function QueensFreeBoard({
  level,
  onLevelChange,
  puzzle,
  onNext,
}: {
  readonly level: FreePlayLevel;
  readonly onLevelChange: (level: FreePlayLevel) => void;
  readonly puzzle: FreeQueensPuzzle;
  readonly onNext: () => void;
}) {
  const board = useQueensBoard(puzzle.daily);

  const choices = [levelChoice(level, onLevelChange)];
  return (
    <EndingStage
      over={board.state.status === "solved"}
      won
      ending={() => (
        <FreePlaySolvedCard game="queens" choices={choices} onAgain={onNext} />
      )}
    >
      <FreePlayChrome
        game="queens"
        choices={choices}
        pageModifier={styles.pageQueens ?? ""}
        state={{ kind: "playing", readouts: queensReadouts(board) }}
      >
        <BoardPanel board={board} />
      </FreePlayChrome>
    </EndingStage>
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
