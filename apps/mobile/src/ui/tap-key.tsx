import { use, useMemo, useRef, useState, type ReactNode } from "react";
import { View, type StyleProp, type ViewStyle } from "react-native";
import { GestureDetector, useTapGesture } from "react-native-gesture-handler";

import { cellAccess } from "../play/cell-access";
import { ScrollGrabs } from "./desk";

// A tap per finger, which a `Pressable` is not. Android's scroll view takes the
// touch without failing the tap, so a tap the page grabbed is dropped here.
export function TapKey({
  testID,
  label,
  onTap,
  style,
  children,
}: {
  readonly testID: string;
  readonly label: string;
  readonly onTap: () => void;
  readonly style: StyleProp<ViewStyle>;
  readonly children: (pressed: boolean) => ReactNode;
}) {
  const [pressed, setPressed] = useState(false);
  const grabs = use(ScrollGrabs);
  const grabsBefore = useRef(0);
  const config = useMemo(
    () => ({
      testID,
      disableReanimated: true,
      maxDistance: 20,
      maxDuration: 60_000,
      onBegin: () => {
        grabsBefore.current = grabs.current;
        setPressed(true);
      },
      onActivate: () => {
        if (grabs.current === grabsBefore.current) {
          onTap();
        }
      },
      onFinalize: () => {
        setPressed(false);
      },
    }),
    [testID, onTap, grabs],
  );
  const gesture = useTapGesture(config);
  const access = useMemo(
    () =>
      cellAccess({
        label,
        actions: [],
        onActivate: onTap,
        onAction: () => undefined,
      }),
    [label, onTap],
  );

  return (
    <GestureDetector gesture={gesture}>
      <View {...access} testID={testID} collapsable={false} style={style}>
        {children(pressed)}
      </View>
    </GestureDetector>
  );
}
