import { messages } from "@miolos/play/i18n";
import { MISTAKE_LIMIT } from "@miolos/play/play/mistakes";
import type { Accent } from "@miolos/ui/accents";
import { View } from "react-native";

import { accentTint, useTheme } from "../theme";

const DOT = { width: 11, height: 11, borderRadius: 5.5 };

export function MistakeMarks({
  left,
  accent,
}: {
  readonly left: number;
  readonly accent: Accent;
}) {
  const { palette } = useTheme();
  const { accentApp, ink } = palette;

  return (
    <View
      accessible
      accessibilityRole="image"
      accessibilityLabel={messages.play.mistakes.aria(left)}
      style={{ flexDirection: "row", gap: 7 }}
    >
      {Array.from({ length: MISTAKE_LIMIT }, (_unused, at) =>
        at < left ? (
          <View key={at}>
            <View
              style={{
                ...DOT,
                position: "absolute",
                top: 1.5,
                left: 1.5,
                backgroundColor: accentTint(palette, accent, 0.45),
              }}
            />
            <View style={{ ...DOT, backgroundColor: ink }} />
          </View>
        ) : (
          <View
            key={at}
            style={{
              ...DOT,
              borderWidth: 1.5,
              borderColor: accentApp,
              backgroundImage: `linear-gradient(to bottom left, ${accentApp} 50%, transparent 50%)`,
            }}
          />
        ),
      )}
    </View>
  );
}
