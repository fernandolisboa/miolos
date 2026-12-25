import { spacing } from "@miolos/ui/tokens";
import { createContext, useRef, type ReactNode, type RefObject } from "react";
import { ScrollView } from "react-native";

import { useTheme } from "../theme";

const TILE = `${spacing[6]}px ${spacing[6]}px`;

export const ScrollGrabs = createContext<RefObject<number>>({ current: 0 });

export function Desk({ children }: { readonly children: ReactNode }) {
  const { palette, dot } = useTheme();
  const grabs = useRef(0);
  const count = () => {
    grabs.current += 1;
  };

  return (
    <ScrollView
      testID="desk"
      keyboardShouldPersistTaps="handled"
      onScrollBeginDrag={count}
      onMomentumScrollEnd={count}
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
