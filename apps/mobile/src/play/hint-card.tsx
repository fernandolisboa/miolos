import {
  hintCardWidth,
  placeHintCard,
  type Box,
} from "@miolos/play/play/hint-card-place";
import type { Accent } from "@miolos/ui/accents";
import { durations, easeSettle, shadows, spacing } from "@miolos/ui/tokens";
import { useState } from "react";
import { View } from "react-native";
import Animated, {
  cubicBezier,
  useReducedMotion,
} from "react-native-reanimated";

import { accentTint, useTheme } from "../theme";
import { Raised } from "../ui/raised";
import { type } from "../ui/type";
import { Text } from "../ui/text";

const arrive = {
  animationName: { from: { opacity: 0, transform: [{ scale: 0.96 }] } },
  animationDuration: durations.base,
  animationTimingFunction: cubicBezier(...easeSettle),
} as const;

export function HintCard({
  text,
  cell,
  area,
  accent,
}: {
  readonly text: string;
  readonly cell: Box;
  readonly area: Box;
  readonly accent: Accent;
}) {
  const { palette } = useTheme();
  const reduced = useReducedMotion();
  const [size, setSize] = useState<{ width: number; height: number } | null>(
    null,
  );
  const spot = size === null ? null : placeHintCard(cell, size, area);
  const edge = {
    borderColor: palette.line,
    backgroundColor: palette.paperCard,
  };

  return (
    <View
      aria-hidden
      style={{
        position: "absolute",
        left: spot?.left ?? area.left,
        top: spot?.top ?? area.top,
        width: hintCardWidth(cell, area),
        alignItems: "flex-start",
        opacity: spot === null ? 0 : 1,
        pointerEvents: "none",
      }}
    >
      <Animated.View
        testID="hint-card"
        onLayout={({ nativeEvent: { layout } }) => {
          setSize({ width: layout.width, height: layout.height });
        }}
        style={spot === null || reduced ? null : arrive}
      >
        <Raised
          offset={shadows.sm}
          shadowColor={accentTint(palette, accent, 0.3)}
          faceStyle={{
            ...edge,
            borderWidth: 1,
            paddingVertical: spacing[2],
            paddingHorizontal: spacing[3],
          }}
        >
          <Text style={[type.note, { color: palette.ink }]}>{text}</Text>
          {spot === null ? null : (
            <View
              style={{
                ...edge,
                position: "absolute",
                left: spot.tail - 6,
                width: 10,
                height: 10,
                transform: [{ rotate: "45deg" }],
                ...(spot.below
                  ? { top: -6, borderTopWidth: 1, borderLeftWidth: 1 }
                  : { bottom: -6, borderBottomWidth: 1, borderRightWidth: 1 }),
              }}
            />
          )}
        </Raised>
      </Animated.View>
    </View>
  );
}
