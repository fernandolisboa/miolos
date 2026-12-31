import { spacing } from "@miolos/ui/tokens";
import { View } from "react-native";

import { useTheme } from "../theme";
import { type } from "../ui/type";
import { Text } from "../ui/text";

const SIZE = 34;

export function RevealedWords({
  lead,
  words,
}: {
  readonly lead: string;
  readonly words: readonly string[];
}) {
  const { palette } = useTheme();

  return (
    <View
      style={{
        alignItems: "center",
        gap: spacing[1],
        marginTop: spacing[6],
      }}
    >
      <Text style={[type.body, { textAlign: "center", color: palette.ink2 }]}>
        {lead}
      </Text>
      {words.map((word) => (
        <Text
          key={word}
          style={[
            type.digitKey,
            {
              fontSize: SIZE,
              lineHeight: SIZE * 1.5,
              letterSpacing: SIZE * 0.06,
              color: palette.ink,
            },
          ]}
        >
          {word}
        </Text>
      ))}
    </View>
  );
}
