import { crosswordCellLabel } from "@miolos/play/crossword/cell-view";
import { inkOnAccent } from "@miolos/ui/accents";
import { radii, type Palette } from "@miolos/ui/tokens";
import { memo } from "react";
import { Pressable, View } from "react-native";
import Animated, { useReducedMotion } from "react-native-reanimated";

import { cellFace, CellTint } from "../play/cell-parts";
import { glow } from "../play/glow";
import { WrongMark } from "../play/wrong-mark";
import { accentTint, useTheme } from "../theme";
import { type } from "../ui/type";
import { GAP } from "./layout";

function cellLook(
  palette: Palette,
  {
    selected,
    hinted,
    active,
  }: {
    readonly selected: boolean;
    readonly hinted: boolean;
    readonly active: boolean;
  },
) {
  const plain = {
    face: palette.paperDesk,
    edge: palette.line,
    ink: palette.ink,
    number: palette.ink2,
    tint: null,
    cut: hinted ? type.cellGiven : type.cellEntry,
  };
  if (selected) {
    const ink = palette[inkOnAccent.crossword];
    return {
      ...plain,
      face: palette.accentCrossword,
      edge: palette.accentCrossword,
      ink,
      number: ink,
    };
  }
  if (hinted) {
    return {
      ...plain,
      edge: palette.accentCrossword,
      ink: palette.accentCrossword,
      tint: accentTint(palette, "crossword", 0.1),
    };
  }
  return active
    ? { ...plain, tint: accentTint(palette, "crossword", 0.12) }
    : plain;
}

export const CrosswordCell = memo(function CrosswordCell({
  index,
  columns,
  left,
  top,
  size,
  fontSize,
  numberAbove,
  numberSize,
  drop,
  number,
  value,
  blocked,
  selected,
  active,
  hinted,
  wrong,
  glowDelay,
  onTap,
}: {
  readonly index: number;
  readonly columns: number;
  readonly left: number;
  readonly top: number;
  readonly size: number;
  readonly fontSize: number;
  readonly numberAbove: boolean;
  readonly numberSize: number;
  readonly drop: number;
  readonly number: number | null;
  readonly value: string | null;
  readonly blocked: boolean;
  readonly selected: boolean;
  readonly active: boolean;
  readonly hinted: boolean;
  readonly wrong: boolean;
  readonly glowDelay: number | null;
  readonly onTap: (index: number, selected: boolean) => void;
}) {
  const { palette } = useTheme();
  const reduced = useReducedMotion();
  const label = crosswordCellLabel(index, columns, { blocked, value, wrong });
  const box = {
    position: "absolute",
    left,
    top,
    width: size,
    height: size,
  } as const;

  if (blocked) {
    return (
      <View
        testID={`cell-${index}`}
        accessible
        accessibilityLabel={label}
        style={[
          box,
          { borderRadius: radii.cell, backgroundColor: palette.cellBlock },
        ]}
      />
    );
  }

  const look = cellLook(palette, { selected, hinted, active });
  const shine =
    glowDelay === null ? null : glow(palette, "crossword", glowDelay);

  return (
    <Pressable
      testID={`cell-${index}`}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ selected }}
      hitSlop={GAP / 2}
      onPress={() => {
        onTap(index, selected);
      }}
      style={box}
    >
      {({ pressed }) => (
        <Animated.View
          testID={`face-${index}`}
          style={[
            { flex: 1 },
            ...cellFace({ look, pressed, reduced, shine }),
            numberAbove ? { justifyContent: "flex-end" } : { paddingTop: drop },
          ]}
        >
          {look.tint === null ? null : <CellTint color={look.tint} />}
          {number === null ? null : (
            <Animated.Text
              allowFontScaling={false}
              style={[
                type.button,
                {
                  position: "absolute",
                  top: 1,
                  left: 3,
                  fontSize: numberSize,
                  lineHeight: numberSize + 2,
                  color: look.number,
                },
                shine?.ink,
              ]}
            >
              {number}
            </Animated.Text>
          )}
          {value === null ? null : (
            <Animated.Text
              allowFontScaling={false}
              style={[
                look.cut,
                {
                  fontSize,
                  lineHeight: fontSize * 1.2,
                  // Where the number sits above, the letter rests on the floor.
                  marginBottom: numberAbove ? -fontSize * 0.1 : 0,
                  textTransform: "uppercase",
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
      )}
    </Pressable>
  );
});
