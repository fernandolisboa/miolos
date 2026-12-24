import { BINAIRO_SIZE } from "@miolos/games/binairo";
import type { CellValue, PlayState } from "@miolos/play/binairo/state";
import type { BinairoControls } from "@miolos/play/binairo/use-binairo-controls";
import type { Press } from "@miolos/play/play/brush";
import { waveDelays } from "@miolos/play/play/ending";
import { useWrongCells } from "@miolos/play/play/use-wrong-cells";
import { radii } from "@miolos/ui/tokens";
import { useCallback, useMemo } from "react";
import { View } from "react-native";
import { GestureDetector } from "react-native-gesture-handler";

import { useBoardTouch } from "../play/board-touch";
import { squareGrid } from "../play/square-grid";
import { alpha, useTheme } from "../theme";
import { BinairoCell } from "./binairo-cell";

const GAP = 3;
// The card's padding and border around the grid: the digits scale with the card.
const CARD_EDGE = 22;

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
  const { selectCell, tapCell, strokeStart, enterValue, clearCell } = controls;
  const grid = useMemo(() => boardGrid(side), [side]);
  const wrong = useWrongCells(
    "binairo",
    state.solution,
    state.givens,
    state.entries,
    state.mistakes,
  );

  // Selecting first puts the written cell in the undo step, as the site's focus does.
  const tap = useCallback(
    (index: number, press: Press) => {
      selectCell(index);
      tapCell(index, press);
    },
    [selectCell, tapCell],
  );
  const start = useCallback(
    (index: number, press: Press) => {
      selectCell(index);
      strokeStart(index, press);
    },
    [selectCell, strokeStart],
  );
  const activate = useCallback(
    (index: number) => {
      tap(index, "tap");
    },
    [tap],
  );
  const write = useCallback(
    (index: number, value: CellValue) => {
      selectCell(index);
      if (value === null) {
        clearCell();
      } else {
        enterValue(value);
      }
    },
    [selectCell, clearCell, enterValue],
  );

  const { gesture, pressed } = useBoardTouch({
    cellAt: grid.cellAt,
    painting: state.paint.kind !== "cycle",
    onTap: tap,
    onStrokeStart: start,
    onPaintOver: controls.paintOver,
    onStrokeEnd: selectCell,
  });

  const delays = glowing
    ? waveDelays(
        CELLS,
        state.selected === null ? null : (CELLS[state.selected] ?? null),
      )
    : null;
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
  const { palette } = useTheme();
  const { cell } = boardGrid(side);

  return (
    <View style={{ width: side, height: side }}>
      {CELLS.map((_, index) => {
        const { left, top } = cellBox(index, side);
        return (
          <View
            key={index}
            style={{
              position: "absolute",
              left,
              top,
              width: cell,
              height: cell,
              borderWidth: 1.5,
              borderColor: alpha(palette.line, 0.55),
              borderRadius: radii.cell,
              backgroundColor: palette.paperTint,
            }}
          />
        );
      })}
    </View>
  );
}
