import { formatElapsed, messages } from "@miolos/play/i18n";
import { Text } from "react-native";

import { useTheme } from "../theme";
import { type } from "../ui/type";

export function TimerReadout({ elapsedMs }: { readonly elapsedMs: number }) {
  const { palette } = useTheme();
  const elapsed = formatElapsed(elapsedMs);

  return (
    <Text
      accessibilityRole="timer"
      accessibilityLabel={messages.play.timerAria(elapsed)}
      style={[
        type.pencilNote,
        {
          fontSize: 20,
          lineHeight: 24,
          fontVariant: ["tabular-nums"],
          color: palette.ink,
        },
      ]}
    >
      {elapsed}
    </Text>
  );
}
