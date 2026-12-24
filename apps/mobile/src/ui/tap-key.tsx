import { useMemo, useState, type ReactNode } from "react";
import {
  View,
  type StyleProp,
  type ViewProps,
  type ViewStyle,
} from "react-native";
import { GestureDetector, useTapGesture } from "react-native-gesture-handler";

const NO_LIMIT = 2 ** 31 - 1;

// A tap per finger: a second `Pressable` gets no touch until the first is let go.
export function TapKey({
  testID,
  onTap,
  style,
  children,
  ...access
}: Omit<ViewProps, "children" | "style"> & {
  readonly testID: string;
  readonly onTap: () => void;
  readonly style: StyleProp<ViewStyle>;
  readonly children: (pressed: boolean) => ReactNode;
}) {
  const [pressed, setPressed] = useState(false);
  // One config for as long as its inputs hold: each new one crosses to native.
  const config = useMemo(
    () => ({
      testID,
      disableReanimated: true,
      maxDistance: 20,
      maxDuration: NO_LIMIT,
      onBegin: () => {
        setPressed(true);
      },
      onActivate: onTap,
      onFinalize: () => {
        setPressed(false);
      },
    }),
    [testID, onTap],
  );
  const gesture = useTapGesture(config);

  return (
    <GestureDetector gesture={gesture}>
      <View {...access} collapsable={false} style={style}>
        {children(pressed)}
      </View>
    </GestureDetector>
  );
}
