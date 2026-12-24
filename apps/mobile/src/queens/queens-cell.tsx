import { queensCellLabel, regionEdges } from "@miolos/play/queens/cell-view";
import type { QueensCellValue } from "@miolos/play/queens/state";
import type { Palette } from "@miolos/ui/tokens";
import { memo } from "react";
import { StyleSheet, View } from "react-native";
import Animated from "react-native-reanimated";
import Svg, { Path, Rect } from "react-native-svg";

import { copy } from "../copy";
import { cellAccess } from "../play/cell-access";
import { glow } from "../play/glow";
import { WrongMark } from "../play/wrong-mark";
import { accentTint, alpha, useTheme } from "../theme";

const CARET_INSET = 5;

const REGION_FILLS = [
  "queensRegion1",
  "queensRegion2",
  "queensRegion3",
  "queensRegion4",
  "queensRegion5",
  "queensRegion6",
  "queensRegion7",
  "queensRegion8",
  "queensRegion9",
] as const satisfies readonly (keyof Palette)[];

const WRITES: Readonly<Record<string, QueensCellValue>> = {
  queen: 1,
  cross: 0,
  erase: null,
};
const ACTIONS = [
  { name: "queen", label: copy.queens.place },
  { name: "cross", label: copy.queens.cross },
  { name: "erase", label: copy.erase },
];

interface Spot {
  readonly index: number;
  readonly left: number;
  readonly top: number;
  readonly size: number;
  readonly boardSize: number;
  readonly regions: readonly number[];
}

export function regionFace(
  palette: Palette,
  { index, left, top, size, boardSize, regions }: Spot,
) {
  const edges = regionEdges(index, boardSize, regions);
  return {
    position: "absolute",
    left,
    top,
    width: size,
    height: size,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: palette[REGION_FILLS[regions[index]!]!],
    borderTopWidth: edges.top ? 2 : 1,
    borderLeftWidth: edges.left ? 2 : 1,
    borderRightWidth: edges.right ? 2 : 0,
    borderBottomWidth: edges.bottom ? 2 : 0,
    borderTopColor: edges.top ? palette.ink : palette.line,
    borderLeftColor: edges.left ? palette.ink : palette.line,
    borderRightColor: palette.ink,
    borderBottomColor: palette.ink,
  } as const;
}

export const QueensCell = memo(function QueensCell({
  value,
  conflict,
  wrong,
  hinted,
  spotlit,
  reached,
  faded,
  selected,
  glowDelay,
  onActivate,
  onWrite,
  ...spot
}: Spot & {
  readonly value: QueensCellValue;
  readonly conflict: boolean;
  readonly wrong: boolean;
  readonly hinted: boolean;
  readonly spotlit: boolean;
  readonly reached: boolean;
  readonly faded: boolean;
  readonly selected: boolean;
  readonly glowDelay: number | null;
  readonly onActivate: (index: number) => void;
  readonly onWrite: (index: number, value: QueensCellValue) => void;
}) {
  const { palette } = useTheme();
  const { index, size, boardSize, regions } = spot;
  const face = regionFace(palette, spot);
  const inner =
    size -
    Math.max(
      face.borderLeftWidth + face.borderRightWidth,
      face.borderTopWidth + face.borderBottomWidth,
    );

  return (
    <Animated.View
      testID={`cell-${index}`}
      {...cellAccess({
        label: queensCellLabel(index, {
          size: boardSize,
          region: regions[index]!,
          value,
          conflict,
          wrong,
        }),
        actions: ACTIONS,
        onActivate: () => {
          onActivate(index);
        },
        onAction: (name) => {
          onWrite(index, WRITES[name] ?? null);
        },
      })}
      style={[
        face,
        // The site's queen and ✕ keep their ink through the glow.
        glowDelay === null ? null : glow(palette, "queens", glowDelay).face,
      ]}
    >
      {spotlit ? (
        <Tint color={accentTint(palette, "queens", 0.16)} />
      ) : (
        <>
          {faded ? <Tint color={alpha(palette.paperCard, 0.4)} /> : null}
          {reached ? (
            <Tint color={accentTint(palette, "queens", 0.08)} />
          ) : null}
        </>
      )}
      {conflict ? (
        <Ring width={3} color={palette.accentApp} />
      ) : hinted ? (
        <Ring width={2} color={palette.accentQueens} />
      ) : null}
      {value === 1 ? <Queen size={inner * 0.56} ink={palette.ink} /> : null}
      {value === 0 ? <Cross width={inner * 0.36} ink={palette.ink} /> : null}
      {wrong ? <WrongMark cell={size} /> : null}
      {selected ? (
        <View
          testID={`caret-${index}`}
          style={{
            position: "absolute",
            left: CARET_INSET - face.borderLeftWidth,
            top: CARET_INSET - face.borderTopWidth,
            right: CARET_INSET - face.borderRightWidth,
            bottom: CARET_INSET - face.borderBottomWidth,
            borderWidth: 2,
            borderColor: palette.ink,
          }}
        />
      ) : null}
    </Animated.View>
  );
});

function Tint({ color }: { readonly color: string }) {
  return <View style={[StyleSheet.absoluteFill, { backgroundColor: color }]} />;
}

function Ring({
  width,
  color,
}: {
  readonly width: number;
  readonly color: string;
}) {
  return (
    <View
      testID="ring"
      style={[
        StyleSheet.absoluteFill,
        { borderWidth: width, borderColor: color },
      ]}
    />
  );
}

function Queen({ size, ink }: { readonly size: number; readonly ink: string }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Path d="M4 18 2.5 8l5 4L12 4l4.5 8 5-4L20 18Z" fill={ink} />
      <Rect x={4} y={19.5} width={16} height={2.5} rx={1} fill={ink} />
    </Svg>
  );
}

function Cross({
  width,
  ink,
}: {
  readonly width: number;
  readonly ink: string;
}) {
  return ["45deg", "-45deg"].map((rotate) => (
    <View
      key={rotate}
      style={{
        position: "absolute",
        width,
        height: 2,
        backgroundColor: ink,
        transform: [{ rotate }],
      }}
    />
  ));
}
