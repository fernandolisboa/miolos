import type { QueensSize } from "@miolos/core";
import { useWrongCells } from "@miolos/play/play/use-wrong-cells";
import type { QueensBoardState } from "@miolos/play/queens/use-queens-board";
import { useQueensShading } from "@miolos/play/queens/use-queens-shading";
import { useMemo } from "react";
import { View } from "react-native";
import { GestureDetector } from "react-native-gesture-handler";

import { squareGrid } from "../play/square-grid";
import { useStrokeCells } from "../play/use-stroke-cells";
import { useWinWave } from "../play/win-wave";
import { useTheme } from "../theme";
import { QueensCell, regionFace } from "./queens-cell";

const boardGrid = (size: QueensSize, side: number) => squareGrid(size, 0, side);

export const cellBox = (size: QueensSize) => (index: number, side: number) =>
  boardGrid(size, side).boxOf(index);

export function QueensBoard({
  board,
  side,
  glowing,
}: {
  readonly board: QueensBoardState;
  readonly side: number;
  readonly glowing: boolean;
}) {
  const { palette } = useTheme();
  const { state } = board;
  const { size, regions, entries, selected, hint } = state;
  const grid = useMemo(() => boardGrid(size, side), [size, side]);
  const points = useMemo(
    () =>
      regions.map((_region, index) => ({
        x: index % size,
        y: Math.floor(index / size),
      })),
    [regions, size],
  );
  const wrong = useWrongCells(
    "queens",
    state.solution,
    null,
    entries,
    state.mistakes,
  );
  const { reach, faded } = useQueensShading({
    size,
    regions,
    entries,
    selected,
    spotlight: hint.spotlight,
  });
  const { gesture, painted, activate, write } = useStrokeCells({
    entries,
    controls: board,
    painting: true,
    cellAt: grid.cellAt,
  });
  const delays = useWinWave({ glowing, cells: points, painted, selected });

  return (
    <GestureDetector gesture={gesture}>
      <View
        testID="queens-grid"
        collapsable={false}
        // The card is tilted: without this its paper shows between two fills.
        style={{ width: side, height: side, backgroundColor: palette.line }}
      >
        {regions.map((_region, index) => {
          const { left, top } = grid.boxOf(index);
          return (
            <QueensCell
              key={index}
              index={index}
              left={left}
              top={top}
              size={grid.cell}
              boardSize={size}
              regions={regions}
              value={entries[index] ?? null}
              conflict={state.conflicts.has(index)}
              wrong={wrong.has(index)}
              hinted={hint.lastIndex === index}
              spotlit={hint.spotlight.includes(index)}
              reached={reach.has(index)}
              faded={faded.has(index)}
              selected={selected === index}
              glowDelay={delays?.[index] ?? null}
              onActivate={activate}
              onWrite={write}
            />
          );
        })}
      </View>
    </GestureDetector>
  );
}

export function QueensSkeleton({
  size,
  side,
}: {
  readonly size: QueensSize;
  readonly side: number;
}) {
  const { palette } = useTheme();
  const { cell, boxOf } = boardGrid(size, side);
  const regions = Array.from({ length: size * size }, () => 0);

  return (
    <View style={{ width: side, height: side, backgroundColor: palette.line }}>
      {regions.map((_region, index) => {
        const { left, top } = boxOf(index);
        const spot = { index, left, top, size: cell, boardSize: size, regions };
        return (
          <View
            key={index}
            testID="waiting-cell"
            style={regionFace(palette, spot)}
          />
        );
      })}
    </View>
  );
}
