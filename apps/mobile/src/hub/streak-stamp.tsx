import { messages } from "@miolos/play/i18n";
import { shadows, spacing } from "@miolos/ui/tokens";
import { View } from "react-native";

import { useStreak } from "../streak/streak";
import { alpha, useTheme } from "../theme";
import { Raised } from "../ui/raised";
import { type } from "../ui/type";
import { Text } from "../ui/text";

export function StreakStamp() {
  const { palette } = useTheme();
  const days = useStreak()?.streak;
  const red = { color: palette.accentApp, textAlign: "center" } as const;

  return (
    <View
      testID="streak-stamp"
      accessible={days !== undefined}
      aria-hidden={days === undefined}
      accessibilityLabel={
        days === undefined ? undefined : messages.hoje.streak.aria(days)
      }
      style={{ transform: [{ rotate: "2deg" }] }}
    >
      <Raised
        offset={shadows.sm}
        shadowColor={alpha(palette.accentApp, 0.25)}
        faceStyle={{
          paddingVertical: spacing[3],
          paddingHorizontal: spacing[4],
          backgroundColor: palette.paperDesk,
          borderWidth: 1.5,
          borderColor: palette.accentApp,
        }}
      >
        <Text
          testID="streak-days"
          style={[type.streakNumeral, red, { fontVariant: ["tabular-nums"] }]}
        >
          {days ?? "\u00A0"}
        </Text>
        <Text
          style={[
            type.kicker,
            red,
            {
              marginTop: spacing[1],
              fontFamily: type.note.fontFamily,
              letterSpacing: type.kicker.fontSize * 0.14,
            },
          ]}
        >
          {messages.hoje.streak.label}
        </Text>
      </Raised>
    </View>
  );
}
