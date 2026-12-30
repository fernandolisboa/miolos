"use client";

import type { NonogramSize } from "@miolos/core";
import type { NonogramClues } from "@miolos/games/nonogram";
import {
  NONOGRAM_LEVEL_SIZES,
  type FreePlayLevel,
} from "@miolos/play/free-play/catalog";
import type { Choice } from "@miolos/play/free-play/choice";
import type { FreeGeneration } from "@miolos/play/free-play/use-free-generation";
import type { PictureReadouts } from "@miolos/play/free-play/use-free-picture-board";
import { messages } from "@miolos/play/i18n";
import type { ReactNode } from "react";

import { lazyChunk } from "../components/lazy-chunk";
import { BoardSkeleton } from "../nonogram/board";
import { ControlsSkeleton } from "../nonogram/controls";
import { nonogramPageModifier } from "../nonogram/page-class";
import { BoardCard } from "../play/board-card";
import type { PlayChromeReadouts } from "../play/screen-chrome";
import { FreeBoardFrame } from "./board-frame";
import { FreePlayErrorCard } from "./error-card";
import styles from "./free-play.module.css";
import { GeneratingNote } from "./generating-note";
import type { PictureSolvedProps } from "./picture-solved-card";

const useSolvedCard = lazyChunk(() =>
  import("./picture-solved-card").then((module) => module.PictureSolvedCard),
);

interface PictureTable {
  readonly pageModifier?: string;
  readonly readouts: PictureReadouts;
  readonly board: ReactNode;
}

export function PictureFreeScreen({
  level,
  choices,
  generation,
  table,
}: {
  readonly level: FreePlayLevel;
  readonly choices: readonly Choice[];
  readonly generation: FreeGeneration<unknown>;
  readonly table: PictureTable | null;
}) {
  useSolvedCard();

  const size = NONOGRAM_LEVEL_SIZES[level];
  const picture = table?.readouts.picture ?? null;
  return (
    <FreeBoardFrame
      game="nonogram"
      choices={choices}
      pageModifier={[nonogramPageModifier(size), table?.pageModifier]
        .filter(Boolean)
        .join(" ")}
      generation={generation}
      readouts={table === null ? null : chromeReadouts(size, table.readouts)}
      over={picture !== null}
      ending={() =>
        picture === null ? null : (
          <PictureEnding
            choices={choices}
            picture={picture}
            onAgain={generation.regenerate}
          />
        )
      }
      skeleton={<GeneratingBoard size={size} />}
    >
      {table?.board}
    </FreeBoardFrame>
  );
}

function chromeReadouts(
  size: NonogramSize,
  { filled, target, hint, edits }: PictureReadouts,
): PlayChromeReadouts {
  const copy = messages.games.nonogram.play;
  return {
    progressShort: copy.progressShort(size, filled, target),
    progressLong: copy.progressLong(filled, target),
    hint,
    ...edits,
  };
}

function PictureEnding(props: PictureSolvedProps) {
  const card = useSolvedCard();
  if (card.state === "ready") {
    return <card.value {...props} />;
  }
  return (
    <main className={styles.solvedPage}>
      {card.state === "failed" && <FreePlayErrorCard onRetry={props.onAgain} />}
    </main>
  );
}

function GeneratingBoard({ size }: { readonly size: NonogramSize }) {
  const emptyClues: NonogramClues = {
    size,
    rows: Array.from({ length: size }, () => []),
    cols: Array.from({ length: size }, () => []),
  };
  return (
    <BoardCard
      placeholder
      below={<ControlsSkeleton />}
      overlay={<GeneratingNote />}
    >
      <BoardSkeleton size={size} clues={emptyClues} />
    </BoardCard>
  );
}
