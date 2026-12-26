import { DUST, FLICKS } from "@miolos/play/play/flicks";
import { useSettings } from "@miolos/play/settings/settings";
import { accentKey, type Accent } from "@miolos/ui/accents";
import { durations, easeSettle, spacing } from "@miolos/ui/tokens";
import type { ReactNode } from "react";
import { StyleSheet, Text, View, type ViewStyle } from "react-native";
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

// Every step lists the same transforms, so each one is interpolated on its own.
const fallen = (scale: number, rotate: number) => [
  { scale },
  { rotate: `${rotate}deg` },
];

const drop = {
  transformOrigin: "50% 100%",
  animationName: {
    "0%": {
      opacity: 0,
      transform: fallen(1.6, 0),
      animationTimingFunction: cubicBezier(0.55, 0, 1, 0.45),
    },
    "26%": {
      opacity: 1,
      transform: fallen(1, 0),
      animationTimingFunction: "ease-out",
    },
    "44%": { transform: fallen(1, -4) },
    "62%": { transform: fallen(1, 2.5) },
    "80%": { transform: fallen(1, -1) },
    "100%": { opacity: 1, transform: fallen(1, 0) },
  },
  animationDuration: durations.slow * 6,
} as const;

const dust = DUST.map((degrees) => {
  const at = (translateX: `${number}%`, scaleX: number) => [
    { rotate: `${degrees}deg` },
    { translateX },
    { scaleX },
  ];
  return {
    animationName: {
      from: { opacity: 0.9, transform: at("80%", 0.2) },
      to: { opacity: 0, transform: at("130%", 0.5) },
    },
    animationDuration: durations.slow * 2,
    animationDelay: durations.slow * 1.56,
    animationTimingFunction: "ease-out",
  } as const;
});

export function Stamp({
  accent,
  outcome,
  still,
  children,
}: {
  readonly accent: Accent;
  readonly outcome: "won" | "lost";
  readonly still?: boolean | undefined;
  readonly children: ReactNode;
}) {
  const { palette } = useTheme();

  return (
    <EndingFlourish accent={accent} outcome={outcome} still={still}>
      <View
        style={{
          borderWidth: 3,
          borderColor: palette[accentKey[accent]],
          borderRadius: 999,
          paddingVertical: spacing[3],
          paddingHorizontal: spacing[7],
          transform: [{ rotate: TILT }],
        }}
      >
        <Text style={[type.stamp, { lineHeight: 45, color: palette.ink }]}>
          {children}
        </Text>
      </View>
    </EndingFlourish>
  );
}

export function EndingFlourish({
  accent,
  outcome,
  still = false,
  children,
}: {
  readonly accent: Accent;
  readonly outcome: "won" | "lost";
  readonly still?: boolean | undefined;
  readonly children: ReactNode;
}) {
  const { palette } = useTheme();
  const { endAnimation } = useSettings();
  const lively = !useReducedMotion() && endAnimation && !still;
  const color = palette[accentKey[accent]];
  const pill = { borderWidth: 3, borderColor: color, borderRadius: 999 };

  return (
    <Animated.View
      testID="stamp"
      style={lively ? (outcome === "won" ? press : drop) : null}
    >
      {children}
      {lively ? (
        <View
          testID={`stamp-flourish-${outcome}`}
          aria-hidden
          style={[StyleSheet.absoluteFill, { pointerEvents: "none" }]}
        >
          {outcome === "won" ? <Burst color={color} pill={pill} /> : <Dust />}
        </View>
      ) : null}
    </Animated.View>
  );
}

function Burst({
  color,
  pill,
}: {
  readonly color: string;
  readonly pill: ViewStyle;
}) {
  return (
    <>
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
    </>
  );
}

function Dust() {
  const { palette } = useTheme();

  return dust.map((line, index) => (
    <Animated.View
      key={index}
      testID="dust"
      style={[
        {
          position: "absolute",
          bottom: "8%",
          left: "50%",
          width: "46%",
          height: 2,
          borderRadius: 1,
          backgroundColor: palette.ink2,
          opacity: 0,
          transformOrigin: "0% 50%",
        },
        line,
      ]}
    />
  ));
}
