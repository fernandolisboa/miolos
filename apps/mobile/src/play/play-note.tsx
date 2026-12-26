import type { Game } from "@miolos/core";
import { messages } from "@miolos/play/i18n";
import { accentKey } from "@miolos/ui/accents";
import { spacing } from "@miolos/ui/tokens";
import { Text, View } from "react-native";

import { useTheme } from "../theme";
import { type } from "../ui/type";

export function PlayNote({ game }: { readonly game: Game }) {
  const { palette } = useTheme();

  return (
    <View
      testID="play-note"
      style={{
        marginTop: spacing[3],
        paddingLeft: spacing[3],
        borderLeftWidth: 3,
        borderColor: palette[accentKey[game]],
      }}
    >
      <Text style={[type.tagline, { lineHeight: 20, color: palette.ink2 }]}>
        {messages.archive.play.note}
      </Text>
    </View>
  );
}
