import { durations, easeSettle, radii } from "@miolos/ui/tokens";
import { StyleSheet, View } from "react-native";
import { cubicBezier } from "react-native-reanimated";

import { alpha, useTheme } from "../theme";
import type { glow } from "./glow";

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

export function CellTint({ color }: { readonly color: string }) {
  return (
    <View
      style={[
        StyleSheet.absoluteFill,
        { borderRadius: radii.cell - CELL_BORDER, backgroundColor: color },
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

export function SkeletonCell({
  left,
  top,
  size,
}: {
  readonly left: number;
  readonly top: number;
  readonly size: number;
}) {
  const { palette } = useTheme();

  return (
    <View
      style={{
        position: "absolute",
        left,
        top,
        width: size,
        height: size,
        borderWidth: CELL_BORDER,
        borderColor: alpha(palette.line, 0.55),
        borderRadius: radii.cell,
        backgroundColor: palette.paperTint,
      }}
    />
  );
}
