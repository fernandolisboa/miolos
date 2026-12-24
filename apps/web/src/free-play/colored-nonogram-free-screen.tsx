"use client";

import type { NonogramSize } from "@miolos/core";
import { useFreeColoredNonogramBoard } from "@miolos/play/colored-nonogram/use-free-colored-nonogram-board";
import {
  NONOGRAM_LEVEL_SIZES,
  type FreePlayLevel,
} from "@miolos/play/free-play/catalog";
import type { Choice } from "@miolos/play/free-play/choice";
import {
  useFreeColoredNonogram,
  type FreeColoredNonogramPuzzle,
} from "@miolos/play/free-play/use-free-colored-nonogram";

import { ColoredBoard } from "../colored-nonogram/board";
import styles from "../colored-nonogram/colored-board.module.css";
import { ColoredControls } from "../colored-nonogram/controls";
import { nonogramPageModifier } from "../nonogram/page-class";
import { PictureFreeFrame, PictureFreeScreen } from "./picture-free-frame";

const OVERHANG = {
  5: styles.overhang5,
  8: undefined,
  10: styles.overhang10,
  15: styles.overhang15,
} satisfies Record<NonogramSize, string | undefined>;

export function ColoredNonogramFreeScreen({
  level,
  choices,
  pickSeed,
}: {
  readonly level: FreePlayLevel;
  readonly choices: readonly Choice[];
  readonly pickSeed: (() => number) | undefined;
}) {
  const generation = useFreeColoredNonogram(level, { pickSeed });
  const size = NONOGRAM_LEVEL_SIZES[level];
  return (
    <PictureFreeScreen
      level={level}
      choices={choices}
      generation={generation}
      board={(puzzle, onNext) => (
        <ColoredFreeBoard
          size={size}
          choices={choices}
          puzzle={puzzle}
          onNext={onNext}
        />
      )}
    />
  );
}

function ColoredFreeBoard({
  size,
  choices,
  puzzle,
  onNext,
}: {
  readonly size: NonogramSize;
  readonly choices: readonly Choice[];
  readonly puzzle: FreeColoredNonogramPuzzle;
  readonly onNext: () => void;
}) {
  const { state, controls, readouts } = useFreeColoredNonogramBoard(puzzle);

  return (
    <PictureFreeFrame
      choices={choices}
      size={size}
      pageModifier={[
        nonogramPageModifier(size),
        styles.pageColored,
        OVERHANG[size],
      ]
        .filter((name) => name !== undefined)
        .join(" ")}
      readouts={readouts}
      below={
        <ColoredControls
          palette={state.clues.palette}
          brush={state.brush}
          tone={state.tone}
          onSetBrush={controls.setBrush}
          onSetTone={controls.setTone}
        />
      }
      onNext={onNext}
    >
      <ColoredBoard
        size={size}
        clues={state.clues}
        solution={state.solution}
        entries={state.entries}
        mistakes={state.mistakes}
        selected={state.selected}
        hintIndex={state.hint.lastIndex}
        spotlight={state.hint.spotlight}
        onSelect={controls.selectCell}
        onMove={controls.moveSelection}
        onMarkCell={controls.markCell}
        onStrokeStart={controls.strokeStart}
        onEnterValue={controls.enterValue}
        onClear={controls.clearCell}
        onPaintOver={controls.paintOver}
      />
    </PictureFreeFrame>
  );
}
