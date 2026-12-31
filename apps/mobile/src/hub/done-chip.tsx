import type { Game } from "@miolos/core";
import { accentKey } from "@miolos/ui/accents";
import { radii, spacing } from "@miolos/ui/tokens";
import { View } from "react-native";

import { useTheme } from "../theme";
import { type } from "../ui/type";
import { Text } from "../ui/text";

export function DoneChip({
  game,
  children,
}: {
  readonly game: Game;
  readonly children: string;
}) {
  const { palette } = useTheme();

  return (
    <View
      testID="done-chip"
      style={{
        paddingVertical: spacing[1],
        paddingHorizontal: 9,
        borderWidth: 1.5,
        borderColor: palette[accentKey[game]],
        borderRadius: radii.base,
        transform: [{ rotate: "-3deg" }],
      }}
    >
      <Text
        style={[
          type.kicker,
          {
            fontFamily: type.note.fontFamily,
            letterSpacing: type.kicker.fontSize * 0.12,
            color: palette.ink,
          },
        ]}
      >
        {children}
      </Text>
    </View>
  );
}

export function DoneResult({ children }: { readonly children: string }) {
  const { palette } = useTheme();

  return (
    <Text
      style={[
        type.note,
        { fontVariant: ["tabular-nums"], color: palette.ink2 },
      ]}
    >
      {children}
    </Text>
  );
}
