import { messages } from "@miolos/play/i18n";
import { spacing } from "@miolos/ui/tokens";
import { View } from "react-native";

import { useTheme } from "../theme";
import { type } from "../ui/type";
import { Text } from "../ui/text";

export function PlayNote() {
  const { palette } = useTheme();

  return (
    <View testID="play-note" style={{ marginTop: spacing[3] }}>
      <Text style={[type.tagline, { lineHeight: 20, color: palette.ink2 }]}>
        {messages.archive.play.note}
      </Text>
    </View>
  );
}
