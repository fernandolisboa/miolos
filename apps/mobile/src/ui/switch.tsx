import { radii, spacing, touchTargetMin } from "@miolos/ui/tokens";
import { Pressable, Text } from "react-native";

import { useTheme } from "../theme";
import { type } from "./type";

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

  return (
    <Pressable
      accessibilityRole="switch"
      accessibilityState={{ checked }}
      accessibilityLabel={accessibilityLabel}
      disabled={disabled}
      needsOffscreenAlphaCompositing={disabled}
      onPress={() => {
        onToggle(!checked);
      }}
      style={{
        minWidth: 112,
        minHeight: touchTargetMin,
        alignItems: "center",
        justifyContent: "center",
        paddingVertical: spacing[3],
        paddingHorizontal: spacing[5],
        borderWidth: 1.5,
        borderColor: palette.ink,
        borderRadius: radii.base,
        backgroundColor: checked ? palette.ink : palette.paperCard,
        opacity: disabled ? 0.6 : 1,
      }}
    >
      <Text
        style={[
          type.button,
          { color: checked ? palette.paperCard : palette.ink },
        ]}
      >
        {label}
      </Text>
    </Pressable>
  );
}
