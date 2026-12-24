import { BINAIRO_SIZE } from "@miolos/games/binairo";
import type { PlayState } from "@miolos/play/binairo/state";
import type { BinairoControls } from "@miolos/play/binairo/use-binairo-controls";
import { useWrongCells } from "@miolos/play/play/use-wrong-cells";
import { useMemo } from "react";
import { View } from "react-native";
import { GestureDetector } from "react-native-gesture-handler";

import { CARD_EDGE } from "../play/board-well";
import { SkeletonCell } from "../play/cell-parts";
import { squareGrid } from "../play/square-grid";
import { useStrokeCells } from "../play/use-stroke-cells";
import { useWinWave } from "../play/win-wave";
import { BinairoCell } from "./binairo-cell";

const GAP = 3;

const CELLS = Array.from({ length: BINAIRO_SIZE ** 2 }, (_unused, index) => ({
  x: index % BINAIRO_SIZE,
  y: Math.floor(index / BINAIRO_SIZE),
}));

const boardGrid = (side: number) => squareGrid(BINAIRO_SIZE, GAP, side);

export const cellBox = (index: number, side: number) =>
  boardGrid(side).boxOf(index);

export function BinairoBoard({
  state,
  controls,
  side,
  glowing,
}: {
  readonly state: PlayState;
  readonly controls: BinairoControls;
  readonly side: number;
  readonly glowing: boolean;
}) {
  const grid = useMemo(() => boardGrid(side), [side]);
  const wrong = useWrongCells(
    "binairo",
    state.solution,
    state.givens,
    state.entries,
    state.mistakes,
  );

  const { gesture, pressed, painted, activate, write } = useStrokeCells({
    entries: state.entries,
    controls,
    painting: state.paint.kind !== "cycle",
    cellAt: grid.cellAt,
  });

  const delays = useWinWave({
    glowing,
    cells: CELLS,
    painted,
    selected: state.selected,
  });
  const fontSize = Math.min(28, Math.max(14, (side + CARD_EDGE) * 0.055));

  return (
    <GestureDetector gesture={gesture}>
      <View collapsable={false} style={{ width: side, height: side }}>
        {state.givens.map((given, index) => {
          const { left, top } = grid.boxOf(index);
          return (
            <BinairoCell
              key={index}
              index={index}
              left={left}
              top={top}
              size={grid.cell}
              fontSize={fontSize}
              given={given}
              value={given ?? state.entries[index] ?? null}
              invalid={given === null && state.violating.has(index)}
              wrong={wrong.has(index)}
              hinted={state.hint.lastIndex === index}
              spotlit={state.hint.spotlight.includes(index)}
              selected={state.selected === index}
              pressed={pressed === index}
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

export function BinairoSkeleton({ side }: { readonly side: number }) {
  const { cell, boxOf } = boardGrid(side);

  return (
    <View style={{ width: side, height: side }}>
      {CELLS.map((_, index) => {
        const { left, top } = boxOf(index);
        return <SkeletonCell key={index} left={left} top={top} size={cell} />;
      })}
    </View>
  );
}
