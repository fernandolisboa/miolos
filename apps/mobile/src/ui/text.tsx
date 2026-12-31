import type { ComponentProps } from "react";
import {
  Platform,
  StyleSheet,
  useWindowDimensions,
  type TextProps,
  type TextStyle,
} from "react-native";
// eslint-disable-next-line no-restricted-imports -- the one module that wraps it
import { Text as NativeText } from "react-native";
import Animated from "react-native-reanimated";

export const MAX_SCALE = 2;
// The site's 19.5em fold.
const STACK_UNDER = 312;
const TIGHT_UNDER = 1.3;

export function useTextFit() {
  const { width, fontScale } = useWindowDimensions();
  const scale = Math.min(fontScale, MAX_SCALE);
  return { scale, stacked: width / scale < STACK_UNDER };
}

export function Text({
  style,
  ...props
}: ComponentProps<typeof NativeText>): React.ReactElement {
  const { fontScale } = useWindowDimensions();
  return (
    <NativeText
      {...props}
      maxFontSizeMultiplier={MAX_SCALE}
      style={
        Platform.OS === "android" && fontScale > 1 ? loosened(style) : style
      }
    />
  );
}

// see ADR-0202
function loosened(style: TextProps["style"]): TextProps["style"] {
  const flat: TextStyle = StyleSheet.flatten(style) ?? {};
  const { lineHeight, fontSize } = flat;
  return lineHeight !== undefined &&
    fontSize !== undefined &&
    lineHeight / fontSize < TIGHT_UNDER
    ? { ...flat, lineHeight: undefined }
    : style;
}

export function BoardText(props: ComponentProps<typeof NativeText>) {
  return <NativeText {...props} allowFontScaling={false} />;
}

export function AnimatedBoardText(props: ComponentProps<typeof Animated.Text>) {
  // eslint-disable-next-line no-restricted-syntax -- the one module that draws it
  return <Animated.Text {...props} allowFontScaling={false} />;
}
