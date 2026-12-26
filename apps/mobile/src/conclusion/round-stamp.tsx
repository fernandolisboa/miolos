import { accentKey, type Accent } from "@miolos/ui/accents";
import { durations, easeSettle } from "@miolos/ui/tokens";
import { Text } from "react-native";
import Animated, {
  cubicBezier,
  useReducedMotion,
} from "react-native-reanimated";

import { EndingFlourish } from "../play/stamp";
import { useTheme } from "../theme";
import { type } from "../ui/type";

const SIDE = 108;
const TILT = "-6deg";

const settle = {
  animationName: {
    from: { opacity: 0.6, transform: [{ scale: 1.06 }, { rotate: "-9deg" }] },
    to: { opacity: 1, transform: [{ scale: 1 }, { rotate: TILT }] },
  },
  animationDuration: durations.slow,
  animationTimingFunction: cubicBezier(...easeSettle),
  animationFillMode: "both",
} as const;

export interface StampFace {
  readonly label: string;
  readonly value?: string;
  readonly hints?: string;
  readonly spoken: string;
  readonly lost?: boolean;
}

export function RoundStamp({
  accent,
  face: { label, value, hints, spoken, lost = false },
  fresh,
}: {
  readonly accent: Accent;
  readonly face: StampFace;
  readonly fresh: boolean;
}) {
  const { palette } = useTheme();
  const reduced = useReducedMotion();
  const ink = { color: lost ? palette.ink2 : palette.ink };

  return (
    <EndingFlourish
      accent={accent}
      outcome={lost ? "lost" : "won"}
      fresh={fresh}
    >
      <Animated.View
        testID="round-stamp"
        accessible
        accessibilityRole="image"
        accessibilityLabel={spoken}
        style={[
          {
            width: SIDE,
            height: SIDE,
            alignItems: "center",
            justifyContent: "center",
            borderRadius: SIDE / 2,
            borderWidth: lost ? 1.5 : 3,
            borderColor: lost ? palette.ink2 : palette[accentKey[accent]],
            transform: [{ rotate: lost ? "0deg" : TILT }],
          },
          lost || reduced ? null : settle,
        ]}
      >
        <Text
          style={[
            type.note,
            ink,
            {
              fontSize: 11,
              lineHeight: 17,
              letterSpacing: 11 * 0.16,
              textTransform: "uppercase",
            },
          ]}
        >
          {label}
        </Text>
        {value === undefined ? null : (
          <Text
            style={[
              type.streakNumeral,
              ink,
              { fontSize: 28, lineHeight: 33, fontVariant: ["tabular-nums"] },
            ]}
          >
            {value}
          </Text>
        )}
        {hints === undefined ? null : (
          <Text style={[type.tagline, ink, { fontSize: 11, lineHeight: 15 }]}>
            {hints}
          </Text>
        )}
      </Animated.View>
    </EndingFlourish>
  );
}
