import { binairoHintExplanation } from "@miolos/play/binairo/hint";
import {
  DEFAULT_FREE_PLAY_LEVEL,
  type FreePlayLevel,
} from "@miolos/play/free-play/catalog";
import { levelChoice, type Choice } from "@miolos/play/free-play/choice";
import {
  useFreeBinairo,
  type FreeBinairoDeps,
  type FreeBinairoPuzzle,
} from "@miolos/play/free-play/use-free-binairo";
import { useFreeBinairoBoard } from "@miolos/play/free-play/use-free-binairo-board";
import { messages } from "@miolos/play/i18n";
import { hintReadout } from "@miolos/play/play/hint-readout";
import { spacing } from "@miolos/ui/tokens";
import { useState } from "react";

import {
  BinairoBoard,
  BinairoSkeleton,
  cellBox,
} from "../binairo/binairo-board";
import { DIGITS_HEIGHT, DigitButtons } from "../binairo/digit-buttons";
import { useBoardHaptics } from "../play/board-haptics";
import { BoardWell } from "../play/board-well";
import { EndingStage } from "../play/ending-stage";
import { GeneratingNote } from "../play/generating-note";
import { PlayFrame } from "../play/play-frame";
import { FreePlayErrorCard } from "./error-card";
import { generateBinairoOffThread } from "./off-thread";
import { FreePlaySolvedCard } from "./solved-card";

const OFF_THREAD: FreeBinairoDeps = { generate: generateBinairoOffThread };
const BELOW = spacing[4] + DIGITS_HEIGHT;
const TOTAL_CELLS = 64;

export function BinairoFreeScreen({
  deps = OFF_THREAD,
}: {
  readonly deps?: FreeBinairoDeps;
}) {
  const [level, setLevel] = useState<FreePlayLevel>(DEFAULT_FREE_PLAY_LEVEL);
  const { phase, regenerate } = useFreeBinairo(level, deps);
  const choices = [levelChoice(level, setLevel)];

  if (phase.kind === "ready") {
    return (
      <BinairoFreeBoard
        key={`${String(phase.puzzle.seed)}:${level}:${String(phase.run)}`}
        choices={choices}
        puzzle={phase.puzzle}
        onNext={regenerate}
      />
    );
  }

  const failed = phase.kind === "failed";

  return (
    <PlayFrame
      game="binairo"
      choices={choices}
      state={{ kind: failed ? "error" : "generating" }}
    >
      {failed ? (
        <FreePlayErrorCard game="binairo" onRetry={regenerate} />
      ) : (
        <BoardWell
          game="binairo"
          below={<DigitButtons />}
          belowHeight={BELOW}
          cellBox={cellBox}
          overlay={<GeneratingNote />}
        >
          {(side) => <BinairoSkeleton side={side} />}
        </BoardWell>
      )}
    </PlayFrame>
  );
}

function BinairoFreeBoard({
  choices,
  puzzle,
  onNext,
}: {
  readonly choices: readonly Choice[];
  readonly puzzle: FreeBinairoPuzzle;
  readonly onNext: () => void;
}) {
  const { state, controls, filled } = useFreeBinairoBoard(puzzle);
  useBoardHaptics({
    entries: state.entries,
    mistakes: state.mistakes.cells.length,
    status: state.status,
  });

  return (
    <EndingStage
      over={state.status === "solved"}
      won
      ending={() => (
        <FreePlaySolvedCard game="binairo" choices={choices} onAgain={onNext} />
      )}
    >
      {(glowing) => (
        <PlayFrame
          game="binairo"
          choices={choices}
          state={{
            kind: "playing",
            readouts: {
              progress: messages.games.binairo.play.progressShort(
                filled,
                TOTAL_CELLS,
              ),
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
          <BoardWell
            game="binairo"
            below={
              <DigitButtons
                paint={state.paint}
                onToggle={controls.toggleMode}
              />
            }
            belowHeight={BELOW}
            cellBox={cellBox}
          >
            {(side) => (
              <BinairoBoard
                state={state}
                controls={controls}
                side={side}
                glowing={glowing}
              />
            )}
          </BoardWell>
        </PlayFrame>
      )}
    </EndingStage>
  );
}
