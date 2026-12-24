"use client";

import {
  DEFAULT_FREE_PLAY_LEVEL,
  type FreePlayLevel,
  type NonogramVariant,
} from "@miolos/play/free-play/catalog";
import type { Choice } from "@miolos/play/free-play/choice";
import { nonogramChoices } from "@miolos/play/free-play/nonogram-choices";
import {
  useFreeNonogram,
  type FreeNonogramDeps,
  type FreeNonogramPuzzle,
} from "@miolos/play/free-play/use-free-nonogram";
import { useFreeNonogramBoard } from "@miolos/play/free-play/use-free-nonogram-board";
import { useState } from "react";

import { lazyChunk } from "../components/lazy-chunk";
import { Board } from "../nonogram/board";
import { Controls } from "../nonogram/controls";
import { nonogramPageModifier } from "../nonogram/page-class";
import { ColoredGridIcon } from "./colored-grid-icon";
import {
  NonogramFreeShell,
  PictureFreeFrame,
  PictureFreeScreen,
} from "./picture-free-frame";

const useColoredChunk = lazyChunk(() =>
  import("./colored-nonogram-free-screen").then(
    (module) => module.ColoredNonogramFreeScreen,
  ),
);

export function NonogramFreeScreen({
  deps,
}: {
  readonly deps?: FreeNonogramDeps;
}) {
  const [level, setLevel] = useState<FreePlayLevel>(DEFAULT_FREE_PLAY_LEVEL);
  const [variant, setVariant] = useState<NonogramVariant>("classico");
  const choices = nonogramChoices({
    level,
    onLevel: setLevel,
    variant,
    onVariant: setVariant,
    icon: <ColoredGridIcon />,
  });

  return variant === "classico" ? (
    <ClassicFreeNonogram level={level} choices={choices} deps={deps} />
  ) : (
    <ColoredFreeNonogram
      level={level}
      choices={choices}
      pickSeed={deps?.pickSeed}
    />
  );
}

function ColoredFreeNonogram({
  level,
  choices,
  pickSeed,
}: {
  readonly level: FreePlayLevel;
  readonly choices: readonly Choice[];
  readonly pickSeed: (() => number) | undefined;
}) {
  const [asks, setAsks] = useState(0);
  const chunk = useColoredChunk(asks);

  if (chunk.state === "ready") {
    return <chunk.value level={level} choices={choices} pickSeed={pickSeed} />;
  }
  return (
    <NonogramFreeShell
      level={level}
      choices={choices}
      {...(chunk.state === "failed"
        ? { onRetry: () => setAsks((count) => count + 1) }
        : {})}
    />
  );
}

function ClassicFreeNonogram({
  level,
  choices,
  deps,
}: {
  readonly level: FreePlayLevel;
  readonly choices: readonly Choice[];
  readonly deps: FreeNonogramDeps | undefined;
}) {
  const generation = useFreeNonogram(level, deps);
  return (
    <PictureFreeScreen
      level={level}
      choices={choices}
      generation={generation}
      board={(puzzle, onNext) => (
        <ClassicFreeBoard choices={choices} puzzle={puzzle} onNext={onNext} />
      )}
    />
  );
}

function ClassicFreeBoard({
  choices,
  puzzle,
  onNext,
}: {
  readonly choices: readonly Choice[];
  readonly puzzle: FreeNonogramPuzzle;
  readonly onNext: () => void;
}) {
  const { state, controls, readouts } = useFreeNonogramBoard(puzzle);

  return (
    <PictureFreeFrame
      choices={choices}
      size={state.size}
      pageModifier={nonogramPageModifier(state.size)}
      readouts={readouts}
      below={<Controls brush={state.brush} onSetBrush={controls.setBrush} />}
      onNext={onNext}
    >
      <Board
        size={state.size}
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
