import type { Accent } from "@miolos/ui/accents";
import { shadows, spacing, touchTargetMin } from "@miolos/ui/tokens";
import { Pressable, useWindowDimensions } from "react-native";

import { accentTint, useTheme } from "../theme";
import { Raised } from "./raised";
import { type } from "./type";
import { Text } from "./text";

export const useRoomy = () => useWindowDimensions().width > 400;

export function Chip({
  label,
  accessibilityLabel = label,
  selected,
  accent,
  onPress,
}: {
  readonly label: string;
  readonly accessibilityLabel?: string;
  readonly selected: boolean;
  readonly accent: Accent;
  readonly onPress: () => void;
}) {
  const { palette } = useTheme();
  const roomy = useRoomy();

  return (
    <Pressable
      accessibilityRole="radio"
      accessibilityState={{ checked: selected }}
      accessibilityLabel={accessibilityLabel}
      onPress={onPress}
      style={{ transform: [{ rotate: selected ? "-1deg" : "0deg" }] }}
    >
      <Raised
        offset={selected ? shadows.sm : 0}
        shadowColor={accentTint(palette, accent, 0.25)}
        faceStyle={{
          minHeight: touchTargetMin,
          minWidth: roomy ? 84 : touchTargetMin,
          alignItems: "center",
          justifyContent: "center",
          paddingVertical: spacing[2],
          paddingHorizontal: roomy ? spacing[4] : spacing[3],
          backgroundColor: palette.paperCard,
          borderWidth: selected ? 1.5 : 1,
          borderColor: selected ? palette.ink : palette.line,
        }}
      >
        <Text
          style={[
            type.button,
            { color: selected ? palette.ink : palette.ink2 },
          ]}
        >
          {label}
        </Text>
      </Raised>
    </Pressable>
  );
}
