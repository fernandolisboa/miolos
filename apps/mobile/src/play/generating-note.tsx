import { messages } from "@miolos/play/i18n";
import { Text } from "react-native";

import { useTheme } from "../theme";
import { type } from "../ui/type";

export function GeneratingNote() {
  const { palette } = useTheme();

  return (
    <Text style={[type.note, { color: palette.ink2, textAlign: "center" }]}>
      {messages.freePlay.generating}
    </Text>
  );
}
