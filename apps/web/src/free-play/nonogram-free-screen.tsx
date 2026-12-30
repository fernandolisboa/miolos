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
} from "@miolos/play/free-play/use-free-nonogram";
import { useFreeNonogramBoard } from "@miolos/play/free-play/use-free-nonogram-board";
import { useState } from "react";

import { lazyChunk } from "../components/lazy-chunk";
import { BoardPanel } from "../nonogram/board-panel";
import { ColoredGridIcon } from "./colored-grid-icon";
import { boardHost } from "./hosted-board";
import { PictureFreeScreen } from "./picture-free-frame";

const useColoredChunk = lazyChunk(() =>
  import("./colored-nonogram-free-screen").then(
    (module) => module.ColoredNonogramFreeScreen,
  ),
);

const useHostedNonogram = boardHost(useFreeNonogramBoard);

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
    <PictureFreeScreen
      level={level}
      choices={choices}
      generation={{
        phase: { kind: chunk.state === "failed" ? "failed" : "generating" },
        regenerate: () => setAsks((count) => count + 1),
      }}
      table={null}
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
  const { current, host } = useHostedNonogram(generation.phase);
  const board = current?.board;

  return (
    <>
      {host}
      <PictureFreeScreen
        level={level}
        choices={choices}
        generation={generation}
        table={
          board === undefined
            ? null
            : {
                readouts: board.readouts,
                board: (
                  <BoardPanel state={board.state} controls={board.controls} />
                ),
              }
        }
      />
    </>
  );
}
