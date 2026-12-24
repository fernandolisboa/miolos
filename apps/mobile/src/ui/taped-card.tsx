import { radii, shadows, spacing } from "@miolos/ui/tokens";
import type { ReactNode } from "react";
import { View } from "react-native";

import { accentKey, alpha, useTheme, type Accent } from "../theme";
import { Raised } from "./raised";

export function TapedCard({
  accent,
  tilt,
  tapeTilt,
  children,
}: {
  readonly accent: Accent;
  readonly tilt: number;
  readonly tapeTilt: number;
  readonly children: ReactNode;
}) {
  const { palette } = useTheme();
  const fill = palette[accentKey[accent]];

  return (
    <View style={{ transform: [{ rotate: `${tilt}deg` }] }}>
      <Raised
        offset={shadows.md}
        shadowColor={alpha(fill, 0.22)}
        style={{
          alignItems: "center",
          gap: 10,
          paddingTop: spacing[6],
          paddingBottom: spacing[3],
          paddingHorizontal: spacing[3],
          backgroundColor: palette.paperCard,
          borderWidth: 1,
          borderColor: palette.line,
        }}
      >
        {children}
      </Raised>
      <View
        testID="tape"
        style={{
          position: "absolute",
          top: -9,
          left: "50%",
          marginLeft: -28,
          width: 56,
          height: 20,
          borderRadius: radii.tape,
          backgroundColor: alpha(fill, 0.34),
          transform: [{ rotate: `${tapeTilt}deg` }],
        }}
      />
    </View>
  );
}
