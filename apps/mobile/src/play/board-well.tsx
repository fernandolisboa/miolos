import { hintArea, type Box } from "@miolos/play/play/hint-card-place";
import { useContext, type ReactElement, type ReactNode } from "react";
import { StyleSheet, View } from "react-native";

import { BoardPaper } from "./board-paper";
import { HintCard } from "./hint-card";
import { HintContext } from "./hint-context";
import type { PlayGame } from "./play-frame";
import { useMeasured, type Size } from "./use-measured";
import { WaitingNote } from "./waiting-note";

const TILT: Readonly<Record<PlayGame, string>> = {
  binairo: "0.4deg",
  sudoku: "-0.4deg",
  nonogram: "-0.7deg",
  crossword: "0.6deg",
  queens: "-0.5deg",
  minesweeper: "0deg",
};

export interface Fit {
  readonly floor: number;
  readonly aspect: number;
  readonly overhang?: number;
  readonly max?: number;
  readonly padding?: number;
}

const FIT: Fit = { floor: 280, aspect: 1 };
const MAX_SIDE = 560;
const PADDING = 10;
export const CARD_EDGE = 2 * (PADDING + 1);

export function boardSide(
  well: Size,
  belowHeight: number,
  { floor, aspect, overhang = 0, max = MAX_SIDE }: Fit = FIT,
): number {
  return Math.min(
    well.width,
    Math.max(well.height - belowHeight - overhang, floor) * aspect,
    max,
  );
}

export function BoardWell({
  game,
  below,
  belowHeight = 0,
  fit = FIT,
  taller = 0,
  cellBox,
  note,
  children,
}: {
  readonly game: PlayGame;
  readonly below?: ReactNode;
  readonly belowHeight?: number;
  readonly fit?: Fit;
  readonly taller?: number;
  readonly cellBox: (index: number, gridSide: number) => Box;
  readonly note?: string | undefined;
  readonly children: (gridSide: number) => ReactNode;
}): ReactElement {
  const hint = useContext(HintContext);
  const { ref, size: well, onLayout } = useMeasured();

  const waiting = note !== undefined;
  const side = well === null ? 0 : boardSide(well, belowHeight, fit);
  const padding = fit.padding ?? PADDING;
  const inset = padding + 1;
  const gridSide = side - 2 * inset;

  return (
    <View
      ref={ref}
      testID="board-well"
      onLayout={onLayout}
      style={{
        flex: 1,
        alignSelf: "stretch",
        minHeight: fit.floor + (fit.overhang ?? 0) + belowHeight,
        zIndex: 1,
      }}
    >
      {well === null ? null : (
        // Out of the flow, or the card's own height would hold the well open.
        <View
          style={[
            StyleSheet.absoluteFill,
            { alignItems: "center", justifyContent: "center" },
          ]}
        >
          <View>
            <View
              testID="board-card"
              aria-hidden={waiting}
              style={{ width: side, transform: [{ rotate: TILT[game] }] }}
            >
              <BoardPaper game={game} padding={padding}>
                {children(gridSide)}
              </BoardPaper>
            </View>
            {note === undefined ? null : <WaitingNote>{note}</WaitingNote>}
          </View>
          <View
            aria-hidden={waiting}
            style={{
              width: side,
              height: belowHeight,
              justifyContent: "flex-end",
            }}
          >
            {below}
          </View>
          {hint === null ? null : (
            <HintCard
              key={hint.cell}
              text={hint.text}
              accent={game}
              {...hintBoxes(
                well,
                side,
                side + taller,
                belowHeight,
                cellBox(hint.cell, gridSide),
                inset,
              )}
            />
          )}
        </View>
      )}
    </View>
  );
}

function hintBoxes(
  well: Size,
  side: number,
  height: number,
  belowHeight: number,
  box: Box,
  inset: number,
) {
  const left = (well.width - side) / 2;
  const top = (well.height - height - belowHeight) / 2;
  const card = { left, top, right: left + side, bottom: top + height };
  return {
    area: hintArea(card, top + inset, well.width),
    cell: {
      left: left + inset + box.left,
      top: top + inset + box.top,
      right: left + inset + box.right,
      bottom: top + inset + box.bottom,
    },
  };
}
