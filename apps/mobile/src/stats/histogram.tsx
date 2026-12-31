import type { StatBar } from "@miolos/play/stats/stats-bars";
import { accentKey, type Accent } from "@miolos/ui/accents";
import { spacing } from "@miolos/ui/tokens";
import { useWindowDimensions, View } from "react-native";

import { accentTint, useTheme } from "../theme";
import { type } from "../ui/type";
import { Text } from "../ui/text";

export function Histogram({
  bars,
  accent,
  today,
}: {
  readonly bars: readonly StatBar[];
  readonly accent: Accent;
  readonly today: number | "all" | undefined;
}) {
  const { palette } = useTheme();
  const narrow = useWindowDimensions().width < 360;
  const track = today === "all" ? 64 : 56;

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
              height: track,
              justifyContent: "flex-end",
            }}
          >
            <View
              testID={`bucket-bar-${index}`}
              style={{
                height: share * track,
                borderTopLeftRadius: 3,
                borderTopRightRadius: 3,
                backgroundColor:
                  today === "all" || index === today
                    ? palette[accentKey[accent]]
                    : accentTint(palette, accent, 0.25),
              }}
            />
          </View>
          <Text
            numberOfLines={1}
            adjustsFontSizeToFit
            style={[
              type.note,
              {
                alignSelf: "stretch",
                textAlign: "center",
                fontSize: 11,
                lineHeight: 17,
                color: palette.ink,
              },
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
