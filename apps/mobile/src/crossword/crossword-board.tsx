import {
  activeEntry,
  cellNumbers,
  entryCells,
  isBlock,
  tapTurnsDirection,
} from "@miolos/play/crossword/grid";
import type { CrosswordBoard } from "@miolos/play/crossword/use-crossword-board";
import { useWrongCells } from "@miolos/play/play/use-wrong-cells";
import { useCallback, useMemo } from "react";
import { View } from "react-native";

import { CARD_EDGE } from "../play/board-well";
import { SkeletonCell } from "../play/cell-parts";
import { squareGrid } from "../play/square-grid";
import { useWinWave } from "../play/win-wave";
import { CrosswordCell, GAP } from "./crossword-cell";

const clamp = (low: number, size: number, high: number) =>
  Math.min(high, Math.max(low, size));

const points = (size: number) =>
  Array.from({ length: size * size }, (_unused, index) => ({
    x: index % size,
    y: Math.floor(index / size),
  }));

export const cellBox = (size: number) => (index: number, side: number) =>
  squareGrid(size, GAP, side).boxOf(index);

export function CrosswordGrid({
  board: { state, selectCell, toggleDirection },
  side,
  glowing,
}: {
  readonly board: CrosswordBoard;
  readonly side: number;
  readonly glowing: boolean;
}) {
  const { size, solution, clues, entries, selected, direction, hint } = state;
  const { cell, boxOf } = squareGrid(size, GAP, side);
  const numbers = useMemo(() => cellNumbers(clues, size), [clues, size]);
  const cells = useMemo(() => points(size), [size]);
  const wrong = useWrongCells(
    "crossword",
    solution,
    null,
    entries,
    state.mistakes,
  );
  const clue = activeEntry(clues, selected, direction, size);
  const active = new Set(clue === undefined ? [] : entryCells(clue, size));
  const delays = useWinWave({ glowing, cells, painted: null, selected });
  const card = side + CARD_EDGE;
  const fontSize =
    size === 7 ? clamp(14, card * 0.064, 23) : clamp(14, card * 0.09, 32);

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
  const { cell, boxOf } = squareGrid(size, GAP, side);

  return (
    <View style={{ width: side, height: side }}>
      {points(size).map((_, index) => {
        const { left, top } = boxOf(index);
        return <SkeletonCell key={index} left={left} top={top} size={cell} />;
      })}
    </View>
  );
}
