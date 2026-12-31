import { shadows, spacing, touchTargetMin } from "@miolos/ui/tokens";
import { Pressable, View } from "react-native";

import { alpha, useTheme } from "../theme";
import { Raised } from "../ui/raised";
import { type } from "../ui/type";
import { Text } from "../ui/text";

const DOT = 13;

export function RadioOption({
  label,
  checked,
  onPress,
}: {
  readonly label: string;
  readonly checked: boolean;
  readonly onPress: () => void;
}) {
  const { palette } = useTheme();
  const color = checked ? palette.ink : palette.ink2;

  return (
    <Pressable
      accessibilityRole="radio"
      accessibilityState={{ checked }}
      accessibilityLabel={label}
      onPress={onPress}
      style={{ flexShrink: 1 }}
    >
      <Raised
        offset={checked ? shadows.sm : 0}
        shadowColor={alpha(palette.ink, 0.18)}
        faceStyle={{
          flexDirection: "row",
          alignItems: "center",
          gap: spacing[2],
          minHeight: touchTargetMin,
          paddingVertical: spacing[2],
          paddingLeft: spacing[3],
          paddingRight: spacing[4],
          backgroundColor: palette.paperDesk,
          borderWidth: 1,
          borderColor: checked ? palette.ink : palette.line,
        }}
      >
        <View
          style={{
            width: DOT,
            height: DOT,
            padding: 2,
            borderWidth: 1,
            borderColor: color,
            borderRadius: DOT / 2,
          }}
        >
          {checked ? (
            <View
              style={{ flex: 1, borderRadius: DOT, backgroundColor: color }}
            />
          ) : null}
        </View>
        <Text style={[type.button, { flexShrink: 1, color: palette.ink }]}>
          {label}
        </Text>
      </Raised>
    </Pressable>
  );
}
