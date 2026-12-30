import { useMemo, type ReactNode } from "react";
import { View, type StyleProp, type ViewStyle } from "react-native";
import { GestureDetector } from "react-native-gesture-handler";

import { cellAccess } from "../play/cell-access";
import { useCellPress } from "../play/use-cell-press";

const SLOP = 20;
const wholeKey = () => 0;

// A press per finger, which a `Pressable` is not.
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
  const { gesture, held } = useCellPress({
    testID,
    cellAt: wholeKey,
    onTap,
    slop: SLOP,
  });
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
        {children(held !== null)}
      </View>
    </GestureDetector>
  );
}
