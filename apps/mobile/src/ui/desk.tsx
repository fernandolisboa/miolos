import { spacing } from "@miolos/ui/tokens";
import {
  createContext,
  use,
  useRef,
  type ReactNode,
  type RefObject,
} from "react";
import { ScrollView, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { alpha, useTheme } from "../theme";

const TILE = `${spacing[6]}px ${spacing[6]}px`;

// Drawn over the page, inside its scroll, so it never needs the status bar's room.
export const DeskNotice = createContext<ReactNode>(null);

export const ScrollGrabs = createContext<RefObject<number>>({ current: 0 });

export function useScrollCounters(grabsRef: RefObject<number>) {
  const count = () => {
    grabsRef.current += 1;
  };
  return { onScrollBeginDrag: count, onMomentumScrollEnd: count };
}

export function Desk({ children }: { readonly children: ReactNode }) {
  const { palette, dot } = useTheme();
  const grabs = useRef(0);
  const counters = useScrollCounters(grabs);
  const notice = use(DeskNotice);
  const insets = useSafeAreaInsets();

  return (
    <View style={{ flex: 1, backgroundColor: palette.paperDesk }}>
      <ScrollView
        testID="desk"
        keyboardShouldPersistTaps="handled"
        {...counters}
        contentContainerStyle={{
          flexGrow: 1,
          paddingTop: insets.top,
          paddingRight: insets.right,
          paddingBottom: insets.bottom,
          paddingLeft: insets.left,
          backgroundImage: `radial-gradient(${dot} 1px, transparent 1px)`,
          backgroundSize: TILE,
        }}
      >
        {notice}
        <ScrollGrabs value={grabs}>{children}</ScrollGrabs>
      </ScrollView>
      <StatusScrim height={insets.top} color={palette.paperDesk} />
    </View>
  );
}

// The page scrolls under the status bar; this keeps the clock and battery legible.
function StatusScrim({
  height,
  color,
}: {
  readonly height: number;
  readonly color: string;
}) {
  return (
    <View
      testID="status-scrim"
      style={{
        position: "absolute",
        top: 0,
        left: 0,
        right: 0,
        height,
        pointerEvents: "none",
        backgroundImage: `linear-gradient(${alpha(color, 0.95)} 80%, ${alpha(color, 0)})`,
      }}
    />
  );
}
