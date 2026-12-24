import { FLICKS } from "@miolos/play/play/flicks";
import { useSettings } from "@miolos/play/settings/settings";
import { accentKey, type Accent } from "@miolos/ui/accents";
import { durations, easeSettle, spacing } from "@miolos/ui/tokens";
import type { ReactNode } from "react";
import { StyleSheet, Text, View } from "react-native";
import Animated, {
  cubicBezier,
  useReducedMotion,
} from "react-native-reanimated";

import { useTheme } from "../theme";
import { type } from "../ui/type";

const TILT = "-6deg";

const press = {
  animationName: {
    from: { opacity: 0.4, transform: [{ translateY: -4 }, { scale: 1.12 }] },
    to: { opacity: 1, transform: [{ translateY: 0 }, { scale: 1 }] },
  },
  animationDuration: durations.slow * 1.6,
  animationTimingFunction: cubicBezier(...easeSettle),
  animationFillMode: "both",
} as const;

const after = {
  animationDelay: durations.slow * 0.8,
  animationTimingFunction: "ease-out",
  animationFillMode: "both",
} as const;

const ring = {
  ...after,
  animationName: {
    from: { opacity: 0.9, transform: [{ rotate: TILT }, { scale: 1 }] },
    to: { opacity: 0, transform: [{ rotate: TILT }, { scale: 1.35 }] },
  },
  animationDuration: durations.slow * 2,
} as const;

const flicks = FLICKS.map(({ degrees, left, top }) => {
  const at = (translateX: number, scaleX: number) => [
    { rotate: `${degrees}deg` },
    { translateX },
    { scaleX },
  ];
  return {
    ...after,
    left: `${left}%`,
    top: `${top}%`,
    animationName: {
      from: { opacity: 0, transform: at(0, 0.6) },
      "30%": { opacity: 1 },
      to: { opacity: 0, transform: at(18, 0.4) },
    },
    animationDuration: durations.slow * 1.8,
  } as const;
});

export function Stamp({
  accent,
  children,
}: {
  readonly accent: Accent;
  readonly children: ReactNode;
}) {
  const { palette } = useTheme();
  const { endAnimation } = useSettings();
  const lively = !useReducedMotion() && endAnimation;
  const color = palette[accentKey[accent]];
  const pill = { borderWidth: 3, borderColor: color, borderRadius: 999 };

  return (
    <Animated.View style={lively ? press : null}>
      <View
        style={{
          ...pill,
          paddingVertical: spacing[3],
          paddingHorizontal: spacing[7],
          transform: [{ rotate: TILT }],
        }}
      >
        <Text style={[type.stamp, { lineHeight: 45, color: palette.ink }]}>
          {children}
        </Text>
      </View>
      {lively ? (
        <View
          testID="stamp-flourish"
          aria-hidden
          style={[StyleSheet.absoluteFill, { pointerEvents: "none" }]}
        >
          <Animated.View style={[StyleSheet.absoluteFill, pill, ring]} />
          {flicks.map((flick, index) => (
            <Animated.View
              key={index}
              style={[
                {
                  position: "absolute",
                  width: 18,
                  height: 4,
                  marginTop: -2,
                  marginLeft: -9,
                  borderRadius: 2,
                  backgroundColor: color,
                },
                flick,
              ]}
            />
          ))}
        </View>
      ) : null}
    </Animated.View>
  );
}
