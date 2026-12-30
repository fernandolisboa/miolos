"use client";

import type { NonogramSize } from "@miolos/core";
import { useFreeColoredNonogramBoard } from "@miolos/play/colored-nonogram/use-free-colored-nonogram-board";
import {
  NONOGRAM_LEVEL_SIZES,
  type FreePlayLevel,
} from "@miolos/play/free-play/catalog";
import type { Choice } from "@miolos/play/free-play/choice";
import { useFreeColoredNonogram } from "@miolos/play/free-play/use-free-colored-nonogram";

import { ColoredBoard } from "../colored-nonogram/board";
import styles from "../colored-nonogram/colored-board.module.css";
import { ColoredControls } from "../colored-nonogram/controls";
import { BoardCard } from "../play/board-card";
import { boardHost } from "./hosted-board";
import { PictureFreeScreen } from "./picture-free-frame";

const OVERHANG = {
  5: styles.overhang5,
  8: undefined,
  10: styles.overhang10,
  15: styles.overhang15,
} satisfies Record<NonogramSize, string | undefined>;

const useHostedColored = boardHost(useFreeColoredNonogramBoard);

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
  const { current, host } = useHostedColored(generation.phase);
  const board = current?.board;
  const size = NONOGRAM_LEVEL_SIZES[level];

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
                pageModifier: [styles.pageColored, OVERHANG[size]]
                  .filter(Boolean)
                  .join(" "),
                readouts: board.readouts,
                board: (
                  <BoardCard
                    below={
                      <ColoredControls
                        palette={board.state.clues.palette}
                        brush={board.state.brush}
                        tone={board.state.tone}
                        onSetBrush={board.controls.setBrush}
                        onSetTone={board.controls.setTone}
                      />
                    }
                  >
                    <ColoredBoard
                      size={size}
                      clues={board.state.clues}
                      solution={board.state.solution}
                      entries={board.state.entries}
                      mistakes={board.state.mistakes}
                      selected={board.state.selected}
                      hintIndex={board.state.hint.lastIndex}
                      spotlight={board.state.hint.spotlight}
                      onSelect={board.controls.selectCell}
                      onMove={board.controls.moveSelection}
                      onMarkCell={board.controls.markCell}
                      onStrokeStart={board.controls.strokeStart}
                      onEnterValue={board.controls.enterValue}
                      onClear={board.controls.clearCell}
                      onPaintOver={board.controls.paintOver}
                    />
                  </BoardCard>
                ),
              }
        }
      />
    </>
  );
}
