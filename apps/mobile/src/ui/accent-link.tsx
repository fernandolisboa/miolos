import { accentKey, inkOnAccent, type Accent } from "@miolos/ui/accents";
import { radii, spacing, touchTargetMin } from "@miolos/ui/tokens";
import { Pressable } from "react-native";

import { useTheme } from "../theme";
import { type } from "./type";
import { Text } from "./text";

export function AccentLink({
  accent,
  label,
  accessibilityLabel,
  onPress,
}: {
  readonly accent: Accent;
  readonly label: string;
  readonly accessibilityLabel?: string;
  readonly onPress: () => void;
}) {
  const { palette } = useTheme();

  return (
    <Pressable
      accessibilityRole="link"
      accessibilityLabel={accessibilityLabel}
      onPress={onPress}
      style={{
        minHeight: touchTargetMin,
        alignItems: "center",
        justifyContent: "center",
        paddingHorizontal: spacing[5],
        backgroundColor: palette[accentKey[accent]],
        borderRadius: radii.base,
      }}
    >
      <Text style={[type.button, { color: palette[inkOnAccent[accent]] }]}>
        {label}
      </Text>
    </Pressable>
  );
}
