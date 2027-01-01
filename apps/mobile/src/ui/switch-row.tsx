import { spacing } from "@miolos/ui/tokens";
import type { ComponentProps } from "react";
import { View } from "react-native";

import { useTheme } from "../theme";
import { Switch } from "./switch";
import { Text } from "./text";
import { type } from "./type";

export function SwitchRow({
  text,
  ...control
}: Omit<ComponentProps<typeof Switch>, "accessibilityLabel"> & {
  readonly text: string;
}) {
  const { palette } = useTheme();

  return (
    <View
      style={{
        flexDirection: "row",
        flexWrap: "wrap",
        alignItems: "center",
        justifyContent: "space-between",
        gap: spacing[4],
        marginTop: spacing[4],
      }}
    >
      <Text
        style={[
          type.body,
          { flexShrink: 1, fontSize: 15, lineHeight: 21, color: palette.ink },
        ]}
      >
        {text}
      </Text>
      <Switch {...control} accessibilityLabel={text} />
    </View>
  );
}
