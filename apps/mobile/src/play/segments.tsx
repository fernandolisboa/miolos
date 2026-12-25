import { accentKey, inkOnAccent, type Accent } from "@miolos/ui/accents";
import { radii, shadows, spacing } from "@miolos/ui/tokens";
import type { ReactNode } from "react";
import { Pressable, View } from "react-native";

import { accentTint, useTheme } from "../theme";
import { Raised } from "../ui/raised";

const EDGE = 1.5;
export const TRAY_EDGE = spacing[1] + EDGE;

export function Tray({ children }: { readonly children: ReactNode }) {
  const { palette } = useTheme();

  return (
    <View
      style={{
        flexDirection: "row",
        alignSelf: "center",
        gap: spacing[1],
        padding: spacing[1],
        borderWidth: EDGE,
        borderColor: palette.line,
        borderRadius: radii.base,
        backgroundColor: palette.paperTint,
      }}
    >
      {children}
    </View>
  );
}

export function Segment({
  accent,
  label,
  width,
  height,
  active,
  onPress,
  children,
}: {
  readonly accent: Accent;
  readonly label: string;
  readonly width: number;
  readonly height: number;
  readonly active: boolean;
  readonly onPress: () => void;
  readonly children: (ink: string) => ReactNode;
}) {
  const { palette } = useTheme();
  const fill = palette[accentKey[accent]];

  return (
    <Pressable
      accessibilityRole="togglebutton"
      accessibilityState={{ checked: active }}
      accessibilityLabel={label}
      onPress={onPress}
    >
      {({ pressed }) => (
        <Raised
          offset={active ? shadows.sm : 0}
          shadowColor={accentTint(palette, accent, 0.22)}
          travel={1}
          pressed={active && pressed}
          faceStyle={{
            width,
            height,
            alignItems: "center",
            justifyContent: "center",
            backgroundColor: active ? fill : undefined,
          }}
        >
          {children(active ? palette[inkOnAccent[accent]] : fill)}
        </Raised>
      )}
    </Pressable>
  );
}
