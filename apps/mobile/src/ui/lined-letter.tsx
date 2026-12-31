import type { ComponentProps } from "react";
import { View } from "react-native";
import Animated, {
  type CSSTransitionProperties,
} from "react-native-reanimated";

import { useTheme } from "../theme";
import { type } from "./type";
import { AnimatedBoardText } from "./text";

const WEIGHT = 2;

export type Settle = Omit<CSSTransitionProperties, "transitionProperty">;

// Android cannot set a text line's thickness, colour or offset. The line stays
// mounted, or it would have no opacity to fade in from.
export function LinedLetter({
  letter,
  size,
  color,
  line,
  settle = null,
  textStyle = null,
}: {
  readonly letter: string;
  readonly size: number;
  readonly color: string;
  readonly line: number | null;
  readonly settle?: Settle | null;
  readonly textStyle?: ComponentProps<typeof AnimatedBoardText>["style"];
}) {
  const { palette } = useTheme();

  return (
    <View>
      <AnimatedBoardText
        style={[
          type.cellGiven,
          {
            fontSize: size,
            lineHeight: size * 1.2,
            textTransform: "uppercase",
            color,
          },
          settle && { ...settle, transitionProperty: "color" },
          textStyle,
        ]}
      >
        {letter}
      </AnimatedBoardText>
      <Animated.View
        testID="line"
        style={[
          {
            position: "absolute",
            left: 0,
            right: 0,
            top: "50%",
            height: WEIGHT,
            marginTop: (line ?? 0) - WEIGHT / 2,
            backgroundColor: palette.ink,
            opacity: line === null ? 0 : 1,
          },
          settle && { ...settle, transitionProperty: "opacity" },
        ]}
      />
    </View>
  );
}
