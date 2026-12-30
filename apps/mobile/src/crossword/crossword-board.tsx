import {
  activeEntry,
  cellNumbers,
  entryCells,
  isBlock,
  tapTurnsDirection,
} from "@miolos/play/crossword/grid";
import type { CrosswordBoard } from "@miolos/play/crossword/use-crossword-board";
import { useCallback, useMemo } from "react";
import { View } from "react-native";

import { CARD_EDGE } from "../play/board-well";
import { SkeletonCells } from "../play/cell-parts";
import { clamp, gridPoints } from "../play/square-grid";
import { useWinWave } from "../play/win-wave";
import { CrosswordCell } from "./crossword-cell";
import { crosswordGrid, crosswordLayout, crosswordMarks } from "./layout";

export function CrosswordGrid({
  board: { state, selectCell, toggleDirection },
  wrong,
  side,
  glowing,
}: {
  readonly board: CrosswordBoard;
  readonly wrong: ReadonlySet<number>;
  readonly side: number;
  readonly glowing: boolean;
}) {
  const { size, solution, clues, entries, selected, direction, hint } = state;
  const { cell, boxOf } = crosswordGrid(size, side);
  const { letter, numberAbove } = crosswordLayout(size);
  const numbers = useMemo(() => cellNumbers(clues, size), [clues, size]);
  const cells = useMemo(() => gridPoints(size), [size]);
  const clue = activeEntry(clues, selected, direction, size);
  const active = new Set(clue === undefined ? [] : entryCells(clue, size));
  const delays = useWinWave({ glowing, cells, painted: null, selected });
  const card = side + CARD_EDGE;
  const fontSize = clamp(14, card * letter.ratio, letter.max);
  const marks = crosswordMarks(size, card);

  const tap = useCallback(
    (index: number, isSelected: boolean) => {
      if (tapTurnsDirection(solution, isSelected ? index : null, index)) {
        toggleDirection();
      } else {
        selectCell(index);
      }
    },
    [solution, selectCell, toggleDirection],
  );

  return (
    <View style={{ width: side, height: side }}>
      {solution.map((_, index) => {
        const { left, top } = boxOf(index);
        return (
          <CrosswordCell
            key={index}
            index={index}
            columns={size}
            left={left}
            top={top}
            size={cell}
            fontSize={fontSize}
            numberAbove={numberAbove}
            numberSize={marks.number}
            drop={marks.drop}
            number={numbers.get(index) ?? null}
            value={entries[index] ?? null}
            blocked={isBlock(solution, index)}
            selected={selected === index}
            active={active.has(index)}
            hinted={hint.lastIndex === index}
            wrong={wrong.has(index)}
            glowDelay={delays?.[index] ?? null}
            onTap={tap}
          />
        );
      })}
    </View>
  );
}

export function CrosswordSkeleton({
  side,
  size,
}: {
  readonly side: number;
  readonly size: number;
}) {
  return (
    <View style={{ width: side, height: side }}>
      <SkeletonCells count={size * size} {...crosswordGrid(size, side)} />
    </View>
  );
}
