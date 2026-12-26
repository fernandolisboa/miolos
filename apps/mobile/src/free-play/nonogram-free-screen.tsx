import { useFreeColoredNonogramBoard } from "@miolos/play/colored-nonogram/use-free-colored-nonogram-board";
import {
  DEFAULT_FREE_PLAY_LEVEL,
  NONOGRAM_LEVEL_SIZES,
  type FreePlayLevel,
  type NonogramVariant,
} from "@miolos/play/free-play/catalog";
import type { Choice } from "@miolos/play/free-play/choice";
import { nonogramChoices } from "@miolos/play/free-play/nonogram-choices";
import {
  useFreeColoredNonogram,
  type FreeColoredNonogramPuzzle,
} from "@miolos/play/free-play/use-free-colored-nonogram";
import {
  boardKey,
  type FreeGeneration,
} from "@miolos/play/free-play/use-free-generation";
import {
  useFreeNonogram,
  type FreeNonogramDeps,
  type FreeNonogramPuzzle,
} from "@miolos/play/free-play/use-free-nonogram";
import { useFreeNonogramBoard } from "@miolos/play/free-play/use-free-nonogram-board";
import type { PictureReadouts } from "@miolos/play/free-play/use-free-picture-board";
import { messages } from "@miolos/play/i18n";
import { Fragment, useState, type ComponentProps, type ReactNode } from "react";

import { ColoredGridIcon } from "../nonogram/colored-grid-icon";
import {
  ClassicWell,
  ColoredWell,
  useNonogramPending,
} from "../nonogram/nonogram-well";
import { PictureArt } from "../nonogram/picture-art";
import { FreeBoard } from "./free-board";
import {
  generateColoredNonogramOffThread,
  generateNonogramOffThread,
} from "./off-thread";
import { PendingBoard } from "./pending-board";

type ColoredDeps = NonNullable<Parameters<typeof useFreeColoredNonogram>[1]>;

export type NonogramScreenDeps = Readonly<{
  classico: FreeNonogramDeps;
  cores: ColoredDeps;
}>;

const OFF_THREAD: NonogramScreenDeps = {
  classico: { generate: generateNonogramOffThread },
  cores: { generate: generateColoredNonogramOffThread },
};

interface Look {
  readonly level: FreePlayLevel;
  readonly variant: NonogramVariant;
  readonly choices: readonly Choice[];
}

export function NonogramFreeScreen({
  deps = OFF_THREAD,
}: {
  readonly deps?: NonogramScreenDeps;
}) {
  const [level, setLevel] = useState<FreePlayLevel>(DEFAULT_FREE_PLAY_LEVEL);
  const [variant, setVariant] = useState<NonogramVariant>("classico");
  const choices = nonogramChoices({
    level,
    onLevel: setLevel,
    variant,
    onVariant: setVariant,
    icon: <ColoredGridIcon on={variant === "cores"} />,
  });
  const look = { level, variant, choices };

  return variant === "classico" ? (
    <ClassicFreeNonogram look={look} deps={deps.classico} />
  ) : (
    <ColoredFreeNonogram look={look} deps={deps.cores} />
  );
}

function ClassicFreeNonogram({
  look,
  deps,
}: {
  readonly look: Look;
  readonly deps: FreeNonogramDeps;
}) {
  const generation = useFreeNonogram(look.level, deps);

  return (
    <PictureFreeScreen
      look={look}
      generation={generation}
      board={(puzzle, onNext) => (
        <ClassicFreeBoard look={look} puzzle={puzzle} onNext={onNext} />
      )}
    />
  );
}

function ColoredFreeNonogram({
  look,
  deps,
}: {
  readonly look: Look;
  readonly deps: ColoredDeps;
}) {
  const generation = useFreeColoredNonogram(look.level, deps);

  return (
    <PictureFreeScreen
      look={look}
      generation={generation}
      board={(puzzle, onNext) => (
        <ColoredFreeBoard look={look} puzzle={puzzle} onNext={onNext} />
      )}
    />
  );
}

function PictureFreeScreen<P extends { readonly seed: number }>({
  look: { level, variant, choices },
  generation: { phase, regenerate },
  board,
}: {
  readonly look: Look;
  readonly generation: FreeGeneration<P>;
  readonly board: (puzzle: P, onNext: () => void) => ReactNode;
}) {
  const pending = useNonogramPending(NONOGRAM_LEVEL_SIZES[level], variant);

  if (phase.kind === "ready") {
    return (
      <Fragment key={boardKey(phase)}>
        {board(phase.puzzle, regenerate)}
      </Fragment>
    );
  }

  return (
    <PendingBoard
      choices={choices}
      failed={phase.kind === "failed"}
      onRetry={regenerate}
      {...pending}
    />
  );
}

function ClassicFreeBoard({
  look,
  puzzle,
  onNext,
}: {
  readonly look: Look;
  readonly puzzle: FreeNonogramPuzzle;
  readonly onNext: () => void;
}) {
  const { state, controls, readouts } = useFreeNonogramBoard(puzzle);

  return (
    <PictureFreeBoard
      look={look}
      state={state}
      readouts={readouts}
      onNext={onNext}
    >
      {(glowing) => (
        <ClassicWell state={state} controls={controls} glowing={glowing} />
      )}
    </PictureFreeBoard>
  );
}

function ColoredFreeBoard({
  look,
  puzzle,
  onNext,
}: {
  readonly look: Look;
  readonly puzzle: FreeColoredNonogramPuzzle;
  readonly onNext: () => void;
}) {
  const { state, controls, readouts } = useFreeColoredNonogramBoard(puzzle);

  return (
    <PictureFreeBoard
      look={look}
      state={state}
      readouts={readouts}
      onNext={onNext}
    >
      {(glowing) => (
        <ColoredWell
          size={NONOGRAM_LEVEL_SIZES[look.level]}
          state={state}
          controls={controls}
          glowing={glowing}
        />
      )}
    </PictureFreeBoard>
  );
}

function PictureFreeBoard({
  look: { level, choices },
  readouts: { filled, target, hint, edits, picture },
  ...board
}: Pick<ComponentProps<typeof FreeBoard>, "state" | "onNext" | "children"> & {
  readonly look: Look;
  readonly readouts: PictureReadouts;
}) {
  return (
    <FreeBoard
      {...board}
      game="nonogram"
      choices={choices}
      readouts={{
        progress: messages.games.nonogram.play.progressShort(
          NONOGRAM_LEVEL_SIZES[level],
          filled,
          target,
        ),
        hint,
        ...edits,
      }}
      picture={
        picture === null ? undefined : (
          <PictureArt
            picture={picture}
            label={messages.freePlay.solved.pictureAria}
            side={132}
            fresh
          />
        )
      }
    />
  );
}
