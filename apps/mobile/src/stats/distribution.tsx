import { BLANK_VALUE } from "@miolos/play/play/blank-value";
import type { StatBar } from "@miolos/play/stats/stats-bars";
import { accentKey, type Accent } from "@miolos/ui/accents";
import { spacing } from "@miolos/ui/tokens";
import { Text, View } from "react-native";

import { accentTint, useTheme } from "../theme";
import { type } from "../ui/type";

export function Distribution({
  bars,
  accent,
  today,
  blank,
}: {
  readonly bars: readonly StatBar[];
  readonly accent: Accent;
  readonly today: number | undefined;
  readonly blank: boolean;
}) {
  const { palette } = useTheme();
  const figure = [
    type.button,
    { color: palette.ink, fontVariant: ["tabular-nums" as const] },
  ];

  return (
    <View style={{ gap: spacing[2] }}>
      {bars.map(({ label, name, count, share }, index) => (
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
          <Text style={[figure, { width: 16, fontSize: 12 }]}>{label}</Text>
          <View style={{ flex: 1, height: 14, flexDirection: "row" }}>
            <View
              testID={`guess-bar-${index}`}
              style={{
                width: `${share * 100}%`,
                borderTopRightRadius: 3,
                borderBottomRightRadius: 3,
                backgroundColor:
                  index === today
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
            {blank ? BLANK_VALUE : count}
          </Text>
        </View>
      ))}
    </View>
  );
}
