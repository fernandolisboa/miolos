import { BLANK_VALUE } from "@miolos/play/play/blank-value";
import type { StatBar } from "@miolos/play/stats/game-stats";
import { accentKey, type Accent } from "@miolos/ui/accents";
import { spacing } from "@miolos/ui/tokens";
import { Text, View } from "react-native";

import { useTheme } from "../theme";
import { type } from "../ui/type";

export function Distribution({
  accent,
  bars,
  waiting,
}: {
  readonly accent: Accent;
  readonly bars: readonly StatBar[];
  readonly waiting: boolean;
}) {
  const { palette } = useTheme();
  const max = Math.max(...bars.map((bar) => bar.count), 1);
  const figure = [type.button, { color: palette.ink }];

  return (
    <View style={{ gap: spacing[2], marginTop: spacing[5] }}>
      {bars.map((bar) => (
        <View
          key={bar.key}
          accessible
          accessibilityRole="image"
          accessibilityLabel={bar.aria}
          style={{
            flexDirection: "row",
            alignItems: "center",
            gap: spacing[2],
          }}
        >
          <Text
            style={[
              figure,
              { width: 16, fontSize: 12, fontVariant: ["tabular-nums"] },
            ]}
          >
            {bar.label}
          </Text>
          <View style={{ flex: 1, height: 14, flexDirection: "row" }}>
            <View
              testID="distribution-bar"
              style={{
                width: `${(bar.count / max) * 100}%`,
                backgroundColor: palette[accentKey[accent]],
                borderTopRightRadius: 3,
                borderBottomRightRadius: 3,
              }}
            />
          </View>
          <Text
            style={[
              figure,
              {
                minWidth: 18,
                fontSize: 13,
                textAlign: "right",
                fontVariant: ["tabular-nums"],
              },
            ]}
          >
            {waiting ? BLANK_VALUE : bar.count}
          </Text>
        </View>
      ))}
    </View>
  );
}
