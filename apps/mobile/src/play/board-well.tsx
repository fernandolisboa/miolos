import { hintArea, type Box } from "@miolos/play/play/hint-card-place";
import { radii, spacing } from "@miolos/ui/tokens";
import {
  useContext,
  useLayoutEffect,
  useRef,
  useState,
  type ReactElement,
  type ReactNode,
} from "react";
import { StyleSheet, View, type HostInstance } from "react-native";

import { accentTint, useTheme } from "../theme";
import { Raised } from "../ui/raised";
import { HintCard } from "./hint-card";
import { HintContext } from "./hint-context";
import type { PlayGame } from "./play-frame";

const TILT: Readonly<Record<PlayGame, string>> = {
  binairo: "0.4deg",
  sudoku: "-0.4deg",
  nonogram: "-0.7deg",
  crossword: "0.6deg",
  queens: "-0.5deg",
  minesweeper: "0deg",
};

interface Fit {
  readonly floor: number;
  readonly aspect: number;
  readonly overhang?: number;
}

const FIT: Fit = { floor: 280, aspect: 1 };
const MAX_SIDE = 560;
const PADDING = 10;
const INSET = PADDING + 1;
export const CARD_EDGE = 2 * INSET;

interface Size {
  readonly width: number;
  readonly height: number;
}

export function boardSide(
  well: Size,
  belowHeight: number,
  { floor, aspect, overhang = 0 }: Fit = FIT,
): number {
  return Math.min(
    well.width,
    Math.max(well.height - belowHeight - overhang, floor) * aspect,
    MAX_SIDE,
  );
}

export function BoardWell({
  game,
  below,
  belowHeight = 0,
  fit = FIT,
  taller = 0,
  cellBox,
  overlay,
  children,
}: {
  readonly game: PlayGame;
  readonly below?: ReactNode;
  readonly belowHeight?: number;
  readonly fit?: Fit;
  readonly taller?: number;
  readonly cellBox: (index: number, gridSide: number) => Box;
  readonly overlay?: ReactNode;
  readonly children: (gridSide: number) => ReactNode;
}): ReactElement {
  const { palette } = useTheme();
  const hint = useContext(HintContext);
  const wellRef = useRef<HostInstance>(null);
  const [well, setWell] = useState<Size | null>(null);

  const measured = ({ width, height }: Size) => {
    setWell((last) =>
      last?.width === width && last.height === height
        ? last
        : { width, height },
    );
  };

  // onLayout alone would paint one frame with no board.
  useLayoutEffect(() => {
    wellRef.current?.measure((_x, _y, width, height) => {
      measured({ width, height });
    });
  }, []);

  const waiting = overlay !== undefined;
  const side = well === null ? 0 : boardSide(well, belowHeight, fit);
  const gridSide = side - CARD_EDGE;

  return (
    <View
      ref={wellRef}
      testID="board-well"
      onLayout={({ nativeEvent: { layout } }) => {
        measured(layout);
      }}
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
              <Raised
                offset={5}
                shadowColor={accentTint(palette, game, 0.2)}
                faceStyle={{
                  padding: PADDING,
                  backgroundColor: palette.paperCard,
                  borderWidth: 1,
                  borderColor: palette.line,
                }}
              >
                {children(gridSide)}
              </Raised>
            </View>
            {waiting ? (
              <View
                style={[
                  StyleSheet.absoluteFill,
                  { alignItems: "center", justifyContent: "center" },
                ]}
              >
                <View
                  style={{
                    paddingVertical: spacing[2],
                    paddingHorizontal: spacing[3],
                    backgroundColor: palette.paperCard,
                    borderRadius: radii.base,
                  }}
                >
                  {overlay}
                </View>
              </View>
            ) : null}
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
) {
  const left = (well.width - side) / 2;
  const top = (well.height - height - belowHeight) / 2;
  const card = { left, top, right: left + side, bottom: top + height };
  return {
    area: hintArea(card, top + INSET, well.width),
    cell: {
      left: left + INSET + box.left,
      top: top + INSET + box.top,
      right: left + INSET + box.right,
      bottom: top + INSET + box.bottom,
    },
  };
}
