import { durations, easeSettle, radii } from "@miolos/ui/tokens";
import type { ReactNode } from "react";
import { View, type StyleProp, type ViewStyle } from "react-native";
import Animated, {
  cubicBezier,
  useReducedMotion,
} from "react-native-reanimated";

const settle = {
  transitionProperty: "transform",
  transitionDuration: durations.fast,
  transitionTimingFunction: cubicBezier(...easeSettle),
} as const;

// A hard shadow that stays put under a face that moves onto it.
export function Raised({
  offset,
  shadowColor,
  travel = 0,
  pressed = false,
  grow = false,
  faceStyle,
  children,
}: {
  readonly offset: number;
  readonly shadowColor: string;
  readonly travel?: number;
  readonly pressed?: boolean;
  readonly grow?: boolean;
  readonly faceStyle?: StyleProp<ViewStyle>;
  readonly children: ReactNode;
}) {
  const reduced = useReducedMotion();
  const move = pressed ? travel : 0;

  return (
    <View style={grow ? { flexGrow: 1 } : null}>
      {offset > 0 ? (
        <View
          testID="raised-shadow"
          style={{
            position: "absolute",
            top: offset,
            left: offset,
            right: -offset,
            bottom: -offset,
            borderRadius: radii.base,
            backgroundColor: shadowColor,
          }}
        />
      ) : null}
      <Animated.View
        testID="raised-face"
        style={[
          { borderRadius: radii.base },
          grow ? { flexGrow: 1 } : null,
          faceStyle,
          { transform: [{ translateX: move }, { translateY: move }] },
          reduced ? null : settle,
        ]}
      >
        {children}
      </Animated.View>
    </View>
  );
}
