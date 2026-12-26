import { touchTargetMin } from "@miolos/ui/tokens";
import { router, type Href } from "expo-router";
import { Pressable, Text } from "react-native";

import { useTheme } from "../theme";
import { type } from "./type";

export function TextLink({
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
      style={{ minHeight: touchTargetMin, justifyContent: "center" }}
    >
      <Text
        style={[
          type.button,
          {
            color: palette.ink,
            borderBottomWidth: 2,
            borderColor: palette.line,
          },
        ]}
      >
        {label}
      </Text>
    </Pressable>
  );
}
