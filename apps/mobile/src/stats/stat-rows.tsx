import type { StatRow } from "@miolos/play/stats/stats-bars";
import { spacing } from "@miolos/ui/tokens";
import { View } from "react-native";

import { useTheme } from "../theme";
import { type } from "../ui/type";
import { Text } from "../ui/text";

export function StatRows({ rows }: { readonly rows: readonly StatRow[] }) {
  const { palette } = useTheme();
  const text = [type.note, { fontSize: 14, lineHeight: 21 }];

  return (
    <View style={{ gap: spacing[3] }}>
      {rows.map(({ label, value }, index) => (
        <View
          key={label}
          accessible
          style={{
            flexDirection: "row",
            justifyContent: "space-between",
            gap: spacing[8],
            ...(index === rows.length - 1
              ? null
              : {
                  paddingBottom: 10,
                  borderBottomWidth: 1,
                  borderBottomColor: palette.lineSoft,
                }),
          }}
        >
          <Text style={[text, { flexShrink: 1, color: palette.ink2 }]}>
            {label}
          </Text>
          <Text
            style={[
              text,
              {
                minWidth: 28,
                textAlign: "right",
                fontFamily: type.button.fontFamily,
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
