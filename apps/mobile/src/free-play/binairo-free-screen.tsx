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
import { boardKey } from "@miolos/play/free-play/use-free-generation";
import { messages } from "@miolos/play/i18n";
import { spacing } from "@miolos/ui/tokens";
import { useState } from "react";

import {
  BinairoBoard,
  BinairoSkeleton,
  cellBox,
} from "../binairo/binairo-board";
import { DIGITS_HEIGHT, DigitButtons } from "../binairo/digit-buttons";
import { BoardWell } from "../play/board-well";
import { FreeBoard } from "./free-board";
import { generateBinairoOffThread } from "./off-thread";
import { PendingBoard } from "./pending-board";

const OFF_THREAD: FreeBinairoDeps = { generate: generateBinairoOffThread };
const BELOW = spacing[4] + DIGITS_HEIGHT;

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
        key={boardKey(phase)}
        choices={choices}
        puzzle={phase.puzzle}
        onNext={regenerate}
      />
    );
  }

  return (
    <PendingBoard
      game="binairo"
      choices={choices}
      failed={phase.kind === "failed"}
      onRetry={regenerate}
      below={<DigitButtons />}
      belowHeight={BELOW}
      cellBox={cellBox}
    >
      {(side) => <BinairoSkeleton side={side} />}
    </PendingBoard>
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
  const { state, controls, hint, filled, total } = useFreeBinairoBoard(puzzle);

  return (
    <FreeBoard
      game="binairo"
      choices={choices}
      state={state}
      readouts={{
        progress: messages.games.binairo.play.progressShort(filled, total),
        hint,
        ...controls.edits,
      }}
      onNext={onNext}
    >
      {(glowing) => (
        <BoardWell
          game="binairo"
          below={
            <DigitButtons paint={state.paint} onToggle={controls.toggleMode} />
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
      )}
    </FreeBoard>
  );
}
