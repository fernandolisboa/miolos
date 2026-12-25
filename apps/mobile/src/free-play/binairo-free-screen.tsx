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
import { useState } from "react";

import { BinairoWell, binairoPending } from "../binairo/binairo-well";
import { FreeBoard } from "./free-board";
import { generateBinairoOffThread } from "./off-thread";
import { PendingBoard } from "./pending-board";

const OFF_THREAD: FreeBinairoDeps = { generate: generateBinairoOffThread };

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
      choices={choices}
      failed={phase.kind === "failed"}
      onRetry={regenerate}
      {...binairoPending}
    />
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
        <BinairoWell state={state} controls={controls} glowing={glowing} />
      )}
    </FreeBoard>
  );
}
