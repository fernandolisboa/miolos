import type { Game } from "@miolos/core";
import { messages } from "@miolos/play/i18n";
import { shadows, spacing } from "@miolos/ui/tokens";
import { Text, View } from "react-native";

import { accentTint, useTheme } from "../theme";
import { Button } from "../ui/button";
import { Raised } from "../ui/raised";
import { type } from "../ui/type";

export function FreePlayErrorCard({
  game,
  onRetry,
}: {
  readonly game: Game;
  readonly onRetry: () => void;
}) {
  const { palette } = useTheme();
  const copy = messages.freePlay.error;

  return (
    <View
      style={{
        alignSelf: "center",
        width: "100%",
        maxWidth: 420,
        transform: [{ rotate: "-0.5deg" }],
      }}
    >
      <Raised
        offset={shadows.md}
        shadowColor={accentTint(palette, game, 0.22)}
        faceStyle={{
          alignItems: "center",
          paddingTop: spacing[8],
          paddingHorizontal: spacing[6],
          paddingBottom: spacing[6],
          backgroundColor: palette.paperCard,
          borderWidth: 1,
          borderColor: palette.line,
        }}
      >
        <Text
          style={[type.errorTitle, { textAlign: "center", color: palette.ink }]}
        >
          {copy.title}
        </Text>
        <Text
          style={[
            type.body,
            {
              marginTop: spacing[3],
              textAlign: "center",
              color: palette.ink2,
            },
          ]}
        >
          {copy.body}
        </Text>
        <View style={{ marginTop: spacing[5] }}>
          <Button
            variant="accent"
            accent={game}
            label={copy.retry}
            onPress={onRetry}
          />
        </View>
      </Raised>
    </View>
  );
}
