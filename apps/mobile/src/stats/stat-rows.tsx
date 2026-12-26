import type { StatRow } from "@miolos/play/stats/game-stats";
import { spacing } from "@miolos/ui/tokens";
import { Text, View } from "react-native";

import { useTheme } from "../theme";
import { type } from "../ui/type";

export function StatRows({ rows }: { readonly rows: readonly StatRow[] }) {
  const { palette } = useTheme();

  return (
    <View style={{ marginTop: spacing[5], gap: spacing[3] }}>
      {rows.map(({ label, value }, index) => (
        <View
          key={label}
          accessible
          style={[
            {
              flexDirection: "row",
              justifyContent: "space-between",
              gap: spacing[8],
            },
            index < rows.length - 1 && {
              borderBottomWidth: 1,
              borderBottomColor: palette.lineSoft,
              paddingBottom: 10,
            },
          ]}
        >
          <Text style={[type.body, { flexShrink: 1, color: palette.ink2 }]}>
            {label}
          </Text>
          <Text
            style={[
              type.button,
              {
                minWidth: 24,
                textAlign: "right",
                fontVariant: ["tabular-nums"],
                color: palette.ink,
              },
            ]}
          >
            {value}
          </Text>
        </View>
      ))}
    </View>
  );
}
