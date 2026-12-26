import type { StatBar } from "@miolos/play/stats/stats-bars";
import { accentKey, type Accent } from "@miolos/ui/accents";
import { spacing } from "@miolos/ui/tokens";
import { Text, useWindowDimensions, View } from "react-native";

import { accentTint, useTheme } from "../theme";
import { type } from "../ui/type";

const TRACK = 56;

export function Histogram({
  bars,
  accent,
  today,
}: {
  readonly bars: readonly StatBar[];
  readonly accent: Accent;
  readonly today: number | undefined;
}) {
  const { palette } = useTheme();
  const narrow = useWindowDimensions().width < 360;

  return (
    <View
      style={{
        flexDirection: "row",
        alignItems: "flex-end",
        gap: narrow ? spacing[1] : spacing[2],
      }}
    >
      {bars.map(({ label, name, share }, index) => (
        <View
          key={label}
          testID={`bucket-${index}`}
          accessible
          accessibilityRole="image"
          accessibilityLabel={name}
          style={{ flex: 1, alignItems: "center", gap: 6 }}
        >
          <View
            style={{
              width: "100%",
              height: TRACK,
              justifyContent: "flex-end",
            }}
          >
            <View
              testID={`bucket-bar-${index}`}
              style={{
                height: share * TRACK,
                borderTopLeftRadius: 3,
                borderTopRightRadius: 3,
                backgroundColor:
                  index === today
                    ? palette[accentKey[accent]]
                    : accentTint(palette, accent, 0.25),
              }}
            />
          </View>
          <Text
            numberOfLines={1}
            style={[
              type.note,
              { fontSize: 11, lineHeight: 17, color: palette.ink },
              index === today
                ? { fontFamily: type.pencilNoteMatch.fontFamily }
                : null,
            ]}
          >
            {label}
          </Text>
        </View>
      ))}
    </View>
  );
}
