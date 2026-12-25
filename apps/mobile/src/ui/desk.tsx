import { spacing } from "@miolos/ui/tokens";
import { createContext, useRef, type ReactNode, type RefObject } from "react";
import { ScrollView } from "react-native";

import { useTheme } from "../theme";

const TILE = `${spacing[6]}px ${spacing[6]}px`;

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

  return (
    <ScrollView
      testID="desk"
      keyboardShouldPersistTaps="handled"
      {...counters}
      style={{ backgroundColor: palette.paperDesk }}
      contentContainerStyle={{
        flexGrow: 1,
        backgroundImage: `radial-gradient(${dot} 1px, transparent 1px)`,
        backgroundSize: TILE,
      }}
    >
      <ScrollGrabs value={grabs}>{children}</ScrollGrabs>
    </ScrollView>
  );
}
