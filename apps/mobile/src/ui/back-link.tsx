import { messages, routes } from "@miolos/play/i18n";
import { spacing, touchTargetMin } from "@miolos/ui/tokens";
import { router, type Href } from "expo-router";
import { Pressable } from "react-native";

import { useTheme } from "../theme";
import { type } from "./type";
import { Text } from "./text";

export interface BackTarget {
  readonly href: Href;
  readonly label: string;
  readonly accessibilityLabel: string;
  // A back link this long takes the room of the play page's kicker.
  readonly replacesKicker?: true;
}

export const TO_HOJE: BackTarget = {
  href: routes.home,
  label: messages.play.back,
  accessibilityLabel: messages.play.backAria,
};

export const TO_CALENDAR: BackTarget = {
  href: routes.archive,
  label: messages.archive.backToIndex,
  accessibilityLabel: messages.archive.backToIndexAria,
};

export const TO_FREE_PLAY: BackTarget = {
  href: routes.freePlay,
  label: messages.freePlay.back,
  accessibilityLabel: messages.freePlay.backToIndexAria,
};

export function BackLink({ href, label, accessibilityLabel }: BackTarget) {
  const { palette } = useTheme();

  return (
    <Pressable
      accessibilityRole="link"
      accessibilityLabel={accessibilityLabel}
      onPress={() => {
        router.dismissTo(href);
      }}
      style={{
        flexShrink: 1,
        minHeight: touchTargetMin,
        justifyContent: "center",
        paddingRight: spacing[3],
      }}
    >
      <Text style={[type.button, { color: palette.ink }]}>{label}</Text>
    </Pressable>
  );
}
