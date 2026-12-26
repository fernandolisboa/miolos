import type { StatBar } from "@miolos/play/stats/game-stats";
import type { Accent } from "@miolos/ui/accents";
import { accentKey } from "@miolos/ui/accents";
import { spacing } from "@miolos/ui/tokens";
import { Text, View } from "react-native";

import { useTheme } from "../theme";
import { type } from "../ui/type";

export function Histogram({
  accent,
  bars,
}: {
  readonly accent: Accent;
  readonly bars: readonly StatBar[];
}) {
  const { palette } = useTheme();
  const max = Math.max(...bars.map((bar) => bar.count), 1);

  return (
    <View
      style={{
        flexDirection: "row",
        alignItems: "flex-end",
        gap: spacing[2],
        marginTop: spacing[5],
      }}
    >
      {bars.map((bar) => (
        <View
          key={bar.key}
          accessible
          accessibilityRole="image"
          accessibilityLabel={bar.aria}
          style={{ flex: 1, alignItems: "center", gap: 6 }}
        >
          <View
            style={{
              alignSelf: "stretch",
              height: 64,
              justifyContent: "flex-end",
            }}
          >
            <View
              testID="histogram-bar"
              style={{
                height: `${(bar.count / max) * 100}%`,
                backgroundColor: palette[accentKey[accent]],
                borderTopLeftRadius: 3,
                borderTopRightRadius: 3,
              }}
            />
          </View>
          <Text
            numberOfLines={1}
            style={[
              type.note,
              {
                fontSize: 11,
                lineHeight: 14,
                fontVariant: ["tabular-nums"],
                color: palette.ink,
              },
            ]}
          >
            {bar.label}
          </Text>
        </View>
      ))}
    </View>
  );
}
