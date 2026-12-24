import { spacing, touchTargetMin } from "@miolos/ui/tokens";
import { router, type Href } from "expo-router";
import { Pressable, Text } from "react-native";

import { useTheme } from "../theme";
import { type } from "./type";

export function BackLink({
  href,
  label,
  accessibilityLabel,
}: {
  readonly href: Href;
  readonly label: string;
  readonly accessibilityLabel: string;
}) {
  const { palette } = useTheme();

  return (
    <Pressable
      accessibilityRole="link"
      accessibilityLabel={accessibilityLabel}
      onPress={() => {
        router.dismissTo(href);
      }}
      style={{
        minHeight: touchTargetMin,
        justifyContent: "center",
        paddingRight: spacing[3],
      }}
    >
      <Text style={[type.button, { color: palette.ink }]}>{label}</Text>
    </Pressable>
  );
}
