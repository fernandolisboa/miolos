"use client";

import { binairoHintExplanation } from "@miolos/play/binairo/hint";
import {
  DEFAULT_FREE_PLAY_LEVEL,
  type FreePlayLevel,
} from "@miolos/play/free-play/catalog";
import { levelChoice } from "@miolos/play/free-play/choice";
import {
  useFreeBinairo,
  type FreeBinairoDeps,
  type FreeBinairoPuzzle,
} from "@miolos/play/free-play/use-free-binairo";
import { useFreeBinairoBoard } from "@miolos/play/free-play/use-free-binairo-board";
import { messages } from "@miolos/play/i18n";
import { hintReadout } from "@miolos/play/play/hint-readout";
import { useState } from "react";

import boardStyles from "../binairo/binairo-screen.module.css";
import { BoardPanel } from "../binairo/board-panel";
import { ControlsSkeleton } from "../binairo/controls";
import { EndingStage } from "../play/ending-stage";
import { BoardCard } from "../play/board-card";
import { FreePlayChrome } from "./chrome";
import { FreePlayErrorCard } from "./error-card";
import { GeneratingNote } from "./generating-note";
import { FreePlaySolvedCard } from "./solved-card";

const TOTAL_CELLS = 64;

const copy = messages.games.binairo.play;

export function BinairoFreeScreen({
  deps,
}: {
  readonly deps?: FreeBinairoDeps;
}) {
  const [level, setLevel] = useState<FreePlayLevel>(DEFAULT_FREE_PLAY_LEVEL);
  const { phase, regenerate } = useFreeBinairo(level, deps);

  if (phase.kind === "ready") {
    return (
      <BinairoFreeBoard
        key={`${String(phase.puzzle.seed)}:${level}:${String(phase.run)}`}
        level={level}
        onLevelChange={setLevel}
        puzzle={phase.puzzle}
        onNext={regenerate}
      />
    );
  }

  return (
    <FreePlayChrome
      game="binairo"
      pageModifier={boardStyles.pageBinairo ?? ""}
      choices={[levelChoice(level, setLevel)]}
      state={{ kind: phase.kind === "failed" ? "error" : "generating" }}
    >
      {phase.kind === "failed" ? (
        <FreePlayErrorCard onRetry={regenerate} />
      ) : (
        <GeneratingBoard />
      )}
    </FreePlayChrome>
  );
}

function BinairoFreeBoard({
  level,
  onLevelChange,
  puzzle,
  onNext,
}: {
  readonly level: FreePlayLevel;
  readonly onLevelChange: (level: FreePlayLevel) => void;
  readonly puzzle: FreeBinairoPuzzle;
  readonly onNext: () => void;
}) {
  const { state, controls, filled } = useFreeBinairoBoard(puzzle);
  const choices = [levelChoice(level, onLevelChange)];
  return (
    <EndingStage
      over={state.status === "solved"}
      won
      ending={() => (
        <FreePlaySolvedCard game="binairo" choices={choices} onAgain={onNext} />
      )}
    >
      <FreePlayChrome
        game="binairo"
        pageModifier={boardStyles.pageBinairo ?? ""}
        choices={choices}
        state={{
          kind: "playing",
          readouts: {
            progressShort: copy.progressShort(filled, TOTAL_CELLS),
            progressLong: copy.progressLong(filled, TOTAL_CELLS),
            hint: {
              ...hintReadout(
                state.hint,
                binairoHintExplanation(state.hint.reason),
              ),
              ready: controls.hintReady,
              onReveal: controls.revealHint,
            },
            ...controls.edits,
          },
        }}
      >
        <BoardPanel state={state} controls={controls} />
      </FreePlayChrome>
    </EndingStage>
  );
}

function GeneratingBoard() {
  return (
    <>
      <BoardCard
        placeholder
        below={<ControlsSkeleton />}
        overlay={<GeneratingNote />}
      >
        <div className={boardStyles.grid}>
          {Array.from({ length: TOTAL_CELLS }, (_unused, index) => (
            <div
              key={index}
              className={`${boardStyles.cell} ${boardStyles.cellSkeleton}`}
            />
          ))}
        </div>
      </BoardCard>
    </>
  );
}
