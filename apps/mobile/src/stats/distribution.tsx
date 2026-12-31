import type { StatBar } from "@miolos/play/stats/stats-bars";
import { accentKey, type Accent } from "@miolos/ui/accents";
import { spacing } from "@miolos/ui/tokens";
import { View } from "react-native";

import { accentTint, useTheme } from "../theme";
import { type } from "../ui/type";
import { Text, useTextFit } from "../ui/text";

export function Distribution({
  bars,
  accent,
  today,
}: {
  readonly bars: readonly StatBar[];
  readonly accent: Accent;
  readonly today: number | "all" | undefined;
}) {
  const { palette } = useTheme();
  const { scale } = useTextFit();
  const figure = [
    type.button,
    { color: palette.ink, fontVariant: ["tabular-nums" as const] },
  ];

  return (
    <View style={{ gap: spacing[2] }}>
      {bars.map(({ label, name, value, share }, index) => (
        <View
          key={label}
          testID={`guess-${index}`}
          accessible
          accessibilityRole="image"
          accessibilityLabel={name}
          style={{
            flexDirection: "row",
            alignItems: "center",
            gap: spacing[2],
          }}
        >
          <Text style={[figure, { width: 16 * scale, fontSize: 12 }]}>
            {label}
          </Text>
          <View style={{ flex: 1, height: 14, flexDirection: "row" }}>
            <View
              testID={`guess-bar-${index}`}
              style={{
                width: `${share * 100}%`,
                borderTopRightRadius: 3,
                borderBottomRightRadius: 3,
                backgroundColor:
                  today === "all" || index === today
                    ? palette[accentKey[accent]]
                    : accentTint(palette, accent, 0.25),
              }}
            />
          </View>
          <Text
            style={[
              figure,
              { minWidth: 18, textAlign: "right", fontSize: 13 },
              index === today
                ? { fontFamily: type.pencilNoteMatch.fontFamily }
                : null,
            ]}
          >
            {value}
          </Text>
        </View>
      ))}
    </View>
  );
}
