import { shadows, spacing } from "@miolos/ui/tokens";
import type { ReactNode } from "react";
import { View } from "react-native";

import { useTheme } from "../theme";
import { Raised } from "./raised";
import { type } from "./type";
import { Text } from "./text";

export function MessageCard({
  title,
  body,
  shadowColor,
  children,
}: {
  readonly title: string;
  readonly body: string;
  readonly shadowColor: string;
  readonly children?: ReactNode;
}) {
  const { palette } = useTheme();

  return (
    <View
      testID="message-card"
      style={{
        alignSelf: "center",
        width: "100%",
        maxWidth: 420,
        transform: [{ rotate: "-0.5deg" }],
      }}
    >
      <Raised
        offset={shadows.md}
        shadowColor={shadowColor}
        faceStyle={{
          alignItems: "center",
          paddingTop: spacing[8],
          paddingHorizontal: spacing[6],
          paddingBottom: spacing[6],
          backgroundColor: palette.paperCard,
          borderWidth: 1,
          borderColor: palette.line,
        }}
      >
        <Text
          accessibilityRole="header"
          style={[type.errorTitle, { textAlign: "center", color: palette.ink }]}
        >
          {title}
        </Text>
        <Text
          style={[
            type.body,
            {
              marginTop: spacing[3],
              textAlign: "center",
              color: palette.ink2,
            },
          ]}
        >
          {body}
        </Text>
        {children === undefined ? null : (
          <View style={{ marginTop: spacing[5] }}>{children}</View>
        )}
      </Raised>
    </View>
  );
}
