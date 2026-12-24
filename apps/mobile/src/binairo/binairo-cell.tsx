import { binairoCellLabel, binairoTone } from "@miolos/play/binairo/cell-view";
import type { CellValue } from "@miolos/play/binairo/state";
import { durations, easeSettle, radii, type Palette } from "@miolos/ui/tokens";
import { memo } from "react";
import { StyleSheet, View } from "react-native";
import Animated, {
  cubicBezier,
  useReducedMotion,
} from "react-native-reanimated";

import { copy } from "../copy";
import { cellAccess } from "../play/cell-access";
import { glow } from "../play/glow";
import { WrongMark } from "../play/wrong-mark";
import { accentTint, useTheme } from "../theme";
import { type } from "../ui/type";

const BORDER = 1.5;

const ACTIONS = [
  { name: "0", label: "0" },
  { name: "1", label: "1" },
  { name: "erase", label: copy.erase },
];

const settle = {
  transitionProperty: "transform",
  transitionDuration: durations.fast,
  transitionTimingFunction: cubicBezier(...easeSettle),
} as const;

function looks(palette: Palette) {
  const desk = { face: palette.paperDesk, edge: palette.line };
  return {
    given: {
      face: palette.paperTint,
      edge: palette.line,
      ink: palette.ink,
      cut: type.cellGiven,
    },
    violating: {
      ...desk,
      edge: palette.accentApp,
      ink: palette.accentApp,
      cut: type.cellEntry,
    },
    hinted: {
      ...desk,
      edge: palette.accentBinairo,
      ink: palette.accentBinairoText,
      cut: type.cellGiven,
    },
    entered: {
      ...desk,
      edge: accentTint(palette, "binairo", 0.5),
      ink: palette.accentBinairo,
      cut: type.cellEntry,
    },
    empty: { ...desk, ink: palette.ink, cut: type.cell },
  };
}

export const BinairoCell = memo(function BinairoCell({
  index,
  left,
  top,
  size,
  fontSize,
  given,
  value,
  invalid,
  wrong,
  hinted,
  spotlit,
  selected,
  pressed,
  glowDelay,
  onActivate,
  onWrite,
}: {
  readonly index: number;
  readonly left: number;
  readonly top: number;
  readonly size: number;
  readonly fontSize: number;
  readonly given: CellValue;
  readonly value: CellValue;
  readonly invalid: boolean;
  readonly wrong: boolean;
  readonly hinted: boolean;
  readonly spotlit: boolean;
  readonly selected: boolean;
  readonly pressed: boolean;
  readonly glowDelay: number | null;
  readonly onActivate: (index: number) => void;
  readonly onWrite: (index: number, value: CellValue) => void;
}) {
  const { palette } = useTheme();
  const reduced = useReducedMotion();
  const tone = binairoTone({ given, value, invalid, hinted });
  const look = looks(palette)[tone];
  const shine = glowDelay === null ? null : glow(palette, "binairo", glowDelay);
  const move = pressed ? 1 : 0;
  const fixed = given !== null;

  return (
    <Animated.View
      testID={`cell-${index}`}
      {...cellAccess({
        label: binairoCellLabel(index, { given, value, invalid, wrong }),
        actions: fixed ? [] : ACTIONS,
        onActivate: () => {
          onActivate(index);
        },
        onAction: (name) => {
          const next = name === "erase" ? null : name === "0" ? 0 : 1;
          if (next !== value) {
            onWrite(index, next);
          }
        },
      })}
      accessibilityState={{ disabled: fixed }}
      style={[
        {
          position: "absolute",
          left,
          top,
          width: size,
          height: size,
          alignItems: "center",
          justifyContent: "center",
          borderWidth: BORDER,
          borderColor: look.edge,
          borderRadius: radii.cell,
          backgroundColor: look.face,
          transform: [{ translateX: move }, { translateY: move }],
        },
        reduced ? null : settle,
        shine?.face,
      ]}
    >
      {tone === "hinted" ? (
        <Tint color={accentTint(palette, "binairo", 0.1)} />
      ) : null}
      {spotlit ? <Tint color={accentTint(palette, "binairo", 0.12)} /> : null}
      {tone === "violating" ? (
        <View
          style={[
            StyleSheet.absoluteFill,
            {
              borderWidth: BORDER,
              borderColor: palette.accentApp,
              borderRadius: radii.cell - BORDER,
            },
          ]}
        />
      ) : null}
      {selected ? (
        <View
          testID={`caret-${index}`}
          style={{
            position: "absolute",
            inset: BORDER,
            borderWidth: 2,
            borderColor: palette.ink,
            borderRadius: radii.cell - 3,
          }}
        />
      ) : null}
      {value === null ? null : (
        <Animated.Text
          style={[
            look.cut,
            {
              fontSize,
              lineHeight: fontSize * 1.2,
              fontVariant: ["tabular-nums"],
              color: look.ink,
            },
            shine?.ink,
          ]}
        >
          {value}
        </Animated.Text>
      )}
      {wrong ? <WrongMark cell={size} /> : null}
    </Animated.View>
  );
});

function Tint({ color }: { readonly color: string }) {
  return (
    <View
      style={[
        StyleSheet.absoluteFill,
        { borderRadius: radii.cell - BORDER, backgroundColor: color },
      ]}
    />
  );
}
