import type { Accent } from "@miolos/ui/accents";
import { radii, shadows, spacing } from "@miolos/ui/tokens";
import type { ReactNode } from "react";
import { View } from "react-native";

import { accentTint, useTheme } from "../theme";
import { Raised } from "./raised";

export function TapedCard({
  accent,
  tilt,
  tapeTilt,
  row = false,
  children,
}: {
  readonly accent: Accent;
  readonly tilt: number;
  readonly tapeTilt: number;
  readonly row?: boolean;
  readonly children: ReactNode;
}) {
  const { palette } = useTheme();

  return (
    <View style={{ flexGrow: 1, transform: [{ rotate: `${tilt}deg` }] }}>
      <Raised
        grow
        offset={shadows.md}
        shadowColor={accentTint(palette, accent, 0.22)}
        faceStyle={{
          flexDirection: row ? "row" : "column",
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
          backgroundColor: accentTint(palette, accent, 0.34),
          transform: [{ rotate: `${tapeTilt}deg` }],
        }}
      />
    </View>
  );
}
