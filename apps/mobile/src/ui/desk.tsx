import { spacing } from "@miolos/ui/tokens";
import type { ReactNode } from "react";
import { ScrollView } from "react-native";

import { useTheme } from "../theme";

const TILE = `${spacing[6]}px ${spacing[6]}px`;

export function Desk({ children }: { readonly children: ReactNode }) {
  const { palette, dot } = useTheme();

  return (
    <ScrollView
      style={{ backgroundColor: palette.paperDesk }}
      contentContainerStyle={{
        flexGrow: 1,
        backgroundImage: `radial-gradient(${dot} 1px, transparent 1px)`,
        backgroundSize: TILE,
      }}
    >
      {children}
    </ScrollView>
  );
}
