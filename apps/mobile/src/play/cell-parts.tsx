import { durations, easeSettle, radii } from "@miolos/ui/tokens";
import { StyleSheet, View } from "react-native";
import { cubicBezier } from "react-native-reanimated";

import { alpha, useTheme } from "../theme";
import type { glow } from "./glow";
import type { SquareGrid } from "./square-grid";

export const CELL_BORDER = 1.5;

const cellSettle = {
  transitionProperty: "transform",
  transitionDuration: durations.fast,
  transitionTimingFunction: cubicBezier(...easeSettle),
} as const;

export function cellFace({
  look,
  pressed,
  reduced,
  shine,
}: {
  readonly look: { readonly face: string; readonly edge: string };
  readonly pressed: boolean;
  readonly reduced: boolean;
  readonly shine: ReturnType<typeof glow> | null;
}) {
  const move = pressed ? 1 : 0;
  return [
    {
      alignItems: "center",
      justifyContent: "center",
      borderWidth: CELL_BORDER,
      borderColor: look.edge,
      borderRadius: radii.cell,
      backgroundColor: look.face,
      transform: [{ translateX: move }, { translateY: move }],
    },
    reduced ? null : cellSettle,
    shine?.face,
  ] as const;
}

export function CellTint({
  color,
  radius = radii.cell - CELL_BORDER,
}: {
  readonly color: string;
  readonly radius?: number;
}) {
  return (
    <View
      style={[
        StyleSheet.absoluteFill,
        { borderRadius: radius, backgroundColor: color },
      ]}
    />
  );
}

export function ViolatingEdge() {
  const { palette } = useTheme();

  return (
    <View
      style={[
        StyleSheet.absoluteFill,
        {
          borderWidth: CELL_BORDER,
          borderColor: palette.accentApp,
          borderRadius: radii.cell - CELL_BORDER,
        },
      ]}
    />
  );
}

export function SkeletonCells({
  count,
  cell,
  boxOf,
}: {
  readonly count: number;
} & Pick<SquareGrid, "cell" | "boxOf">) {
  const { palette } = useTheme();

  return Array.from({ length: count }, (_unused, index) => {
    const { left, top } = boxOf(index);
    return (
      <View
        key={index}
        style={{
          position: "absolute",
          left,
          top,
          width: cell,
          height: cell,
          borderWidth: CELL_BORDER,
          borderColor: alpha(palette.line, 0.55),
          borderRadius: radii.cell,
          backgroundColor: palette.paperTint,
        }}
      />
    );
  });
}

export function Ring({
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

export function Cross({
  width,
  weight,
  ink,
}: {
  readonly width: number;
  readonly weight: number;
  readonly ink: string;
}) {
  return ["45deg", "-45deg"].map((rotate) => (
    <View
      key={rotate}
      testID="cross"
      style={{
        position: "absolute",
        width,
        height: weight,
        backgroundColor: ink,
        transform: [{ rotate }],
      }}
    />
  ));
}
