import { touchTargetMin } from "@miolos/ui/tokens";
import { Pressable, Text } from "react-native";

import { useTheme } from "../theme";
import { type } from "./type";

export function TextLink({
  label,
  accessibilityLabel,
  quiet = false,
  onPress,
}: {
  readonly label: string;
  readonly accessibilityLabel?: string;
  readonly quiet?: boolean;
  readonly onPress: () => void;
}) {
  const { palette } = useTheme();

  return (
    <Pressable
      accessibilityRole="link"
      accessibilityLabel={accessibilityLabel}
      onPress={onPress}
      style={{
        alignSelf: "flex-start",
        minHeight: touchTargetMin,
        justifyContent: "center",
      }}
    >
      <Text
        style={[
          quiet
            ? [
                type.note,
                { color: palette.ink2, textDecorationLine: "underline" },
              ]
            : [
                type.button,
                {
                  color: palette.ink,
                  borderBottomWidth: 2,
                  borderColor: palette.line,
                },
              ],
        ]}
      >
        {label}
      </Text>
    </Pressable>
  );
}
