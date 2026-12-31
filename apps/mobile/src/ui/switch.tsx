import { radii, shadows, spacing, touchTargetMin } from "@miolos/ui/tokens";
import { Pressable, View } from "react-native";

import { alpha, useTheme } from "../theme";
import { Raised } from "./raised";
import { type } from "./type";
import { Text } from "./text";

export function Switch({
  checked,
  label,
  accessibilityLabel,
  disabled = false,
  onToggle,
}: {
  readonly checked: boolean;
  readonly label: string;
  readonly accessibilityLabel: string;
  readonly disabled?: boolean;
  readonly onToggle: (next: boolean) => void;
}) {
  const { palette } = useTheme();
  // A disabled track is never filled, so its dashes show whichever way it is set.
  const filled = checked && !disabled;

  return (
    <Pressable
      accessibilityRole="switch"
      accessibilityState={{ checked }}
      accessibilityLabel={accessibilityLabel}
      disabled={disabled}
      onPress={() => {
        onToggle(!checked);
      }}
      style={{
        flexDirection: "row",
        alignItems: "center",
        gap: spacing[3],
        minWidth: 140,
        minHeight: touchTargetMin,
      }}
    >
      <View
        needsOffscreenAlphaCompositing={disabled}
        style={{ opacity: disabled ? 0.6 : 1 }}
      >
        <Raised
          offset={disabled ? 0 : shadows.sm}
          shadowColor={alpha(palette.ink, 0.18)}
          faceStyle={{
            width: 48,
            height: 28,
            padding: 3,
            alignItems: checked ? "flex-end" : "flex-start",
            borderWidth: 1.5,
            borderStyle: disabled ? "dashed" : "solid",
            borderColor: palette.ink,
            backgroundColor: filled ? palette.ink : palette.paperCard,
          }}
        >
          <View
            testID="switch-knob"
            style={{
              width: 19,
              height: 19,
              borderRadius: radii.tape,
              backgroundColor: filled ? palette.paperCard : palette.ink,
            }}
          />
        </Raised>
      </View>
      <Text style={[type.button, { color: palette.ink }]}>{label}</Text>
    </Pressable>
  );
}
