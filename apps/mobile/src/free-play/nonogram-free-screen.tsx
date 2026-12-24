import { COLORED_PICTURE_RULES } from "@miolos/play/colored-nonogram/marks";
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
import { NONOGRAM_PICTURE_RULES } from "@miolos/play/nonogram/marks";
import { usePictureMarks } from "@miolos/play/nonogram/use-picture-marks";
import {
  Fragment,
  useMemo,
  useState,
  type ComponentProps,
  type ReactNode,
} from "react";
import { useWindowDimensions, View } from "react-native";

import {
  BRUSH_HEIGHT,
  ColoredBrushes,
  ClassicBrushes,
} from "../nonogram/brush-toggle";
import { ColoredGridIcon } from "../nonogram/colored-grid-icon";
import { cellBox, pictureFit } from "../nonogram/geometry";
import { PictureArt } from "../nonogram/picture-art";
import { PictureBoard, PictureSkeleton } from "../nonogram/picture-board";
import { coloredRails, emptyRails, classicRails } from "../nonogram/rails";
import { BoardWell } from "../play/board-well";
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
  const size = NONOGRAM_LEVEL_SIZES[level];
  const { width } = useWindowDimensions();

  if (phase.kind === "ready") {
    return (
      <Fragment key={boardKey(phase)}>
        {board(phase.puzzle, regenerate)}
      </Fragment>
    );
  }

  const rails = emptyRails(size);
  return (
    <PendingBoard
      game="nonogram"
      choices={choices}
      failed={phase.kind === "failed"}
      onRetry={regenerate}
      {...pictureFit(rails, size, variant, width)}
      below={
        <View style={{ pointerEvents: "none" }}>
          <ClassicBrushes brush={null} onSetBrush={() => undefined} />
        </View>
      }
      belowHeight={BRUSH_HEIGHT}
      cellBox={cellBox(rails)}
    >
      {(side) => <PictureSkeleton size={size} side={side} />}
    </PendingBoard>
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
  const { clues, solution, entries, mistakes, brush } = state;
  const marks = usePictureMarks(
    clues,
    solution,
    entries,
    mistakes,
    NONOGRAM_PICTURE_RULES,
  );
  const rails = useMemo(() => classicRails(clues), [clues]);

  return (
    <PictureFreeBoard
      look={look}
      readouts={readouts}
      onNext={onNext}
      below={<ClassicBrushes brush={brush} onSetBrush={controls.setBrush} />}
      state={state}
      controls={controls}
      marks={marks}
      rails={rails}
      tones={null}
      fillMark={1}
    />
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
  const { clues, solution, entries, mistakes, brush, tone } = state;
  const marks = usePictureMarks(
    clues,
    solution,
    entries,
    mistakes,
    COLORED_PICTURE_RULES,
  );
  const rails = useMemo(() => coloredRails(clues), [clues]);

  return (
    <PictureFreeBoard
      look={look}
      readouts={readouts}
      onNext={onNext}
      below={
        <ColoredBrushes
          tones={clues.palette}
          brush={brush}
          tone={tone}
          onSetBrush={controls.setBrush}
          onSetTone={controls.setTone}
        />
      }
      state={state}
      controls={controls}
      marks={marks}
      rails={rails}
      tones={clues.palette}
      fillMark={tone}
    />
  );
}

function PictureFreeBoard({
  look: { level, variant, choices },
  readouts: { filled, target, hint, edits, picture },
  below,
  onNext,
  state,
  rails,
  ...board
}: Omit<ComponentProps<typeof PictureBoard>, "side" | "glowing" | "state"> & {
  readonly look: Look;
  readonly readouts: PictureReadouts;
  readonly below: ReactNode;
  readonly onNext: () => void;
  readonly state: ComponentProps<typeof PictureBoard>["state"] &
    ComponentProps<typeof FreeBoard>["state"];
}) {
  const size = NONOGRAM_LEVEL_SIZES[level];
  const { width } = useWindowDimensions();

  return (
    <FreeBoard
      game="nonogram"
      choices={choices}
      state={state}
      readouts={{
        progress: messages.games.nonogram.play.progressShort(
          size,
          filled,
          target,
        ),
        hint,
        ...edits,
      }}
      picture={picture === null ? undefined : <PictureArt picture={picture} />}
      onNext={onNext}
    >
      {(glowing) => (
        <BoardWell
          game="nonogram"
          {...pictureFit(rails, size, variant, width)}
          below={below}
          belowHeight={BRUSH_HEIGHT}
          cellBox={cellBox(rails)}
        >
          {(side) => (
            <PictureBoard
              {...board}
              state={state}
              rails={rails}
              side={side}
              glowing={glowing}
            />
          )}
        </BoardWell>
      )}
    </FreeBoard>
  );
}
