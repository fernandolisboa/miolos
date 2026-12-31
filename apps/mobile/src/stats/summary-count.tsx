import { BLANK_VALUE } from "@miolos/play/play/blank-value";
import { shadows, spacing } from "@miolos/ui/tokens";
import { View } from "react-native";

import { alpha, useTheme } from "../theme";
import { Raised } from "../ui/raised";
import { type } from "../ui/type";
import { Text } from "../ui/text";

export function SummaryCount({
  words,
  count,
  tilt,
}: {
  readonly words: {
    readonly label: (n?: number) => string;
    readonly aria: (n: number) => string;
  };
  readonly count: number | undefined;
  readonly tilt: number;
}) {
  const { palette } = useTheme();
  const loaded = count !== undefined;

  return (
    <View
      accessible={loaded}
      accessibilityLabel={loaded ? words.aria(count) : undefined}
      aria-hidden={!loaded}
      style={{ flexShrink: 1, transform: [{ rotate: `${tilt}deg` }] }}
    >
      <Raised
        offset={shadows.md}
        shadowColor={alpha(palette.accentApp, 0.25)}
        faceStyle={{
          flexDirection: "row",
          alignItems: "center",
          gap: spacing[4],
          paddingVertical: spacing[3],
          paddingHorizontal: spacing[4],
          backgroundColor: palette.paperDesk,
          borderWidth: 1.5,
          borderColor: palette.accentApp,
        }}
      >
        <Text
          style={[
            type.button,
            {
              minWidth: 18,
              fontSize: 30,
              lineHeight: 36,
              textAlign: "center",
              fontVariant: ["tabular-nums"],
              color: palette.ink,
            },
          ]}
        >
          {loaded ? count : BLANK_VALUE}
        </Text>
        <Text
          style={[
            type.note,
            {
              flexShrink: 1,
              fontSize: 11,
              letterSpacing: 11 * 0.14,
              textTransform: "uppercase",
              color: palette.ink2,
            },
          ]}
        >
          {words.label(count)}
        </Text>
      </Raised>
    </View>
  );
}
