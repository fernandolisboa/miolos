import type { Game } from "@miolos/core";
import type { Choice } from "@miolos/play/free-play/choice";
import { messages } from "@miolos/play/i18n";
import { shadows, spacing, touchTargetMin } from "@miolos/ui/tokens";
import { Pressable, Text, View } from "react-native";

import { ChoiceChips } from "../play/choice-chips";
import { alpha, useTheme } from "../theme";
import { Raised } from "../ui/raised";
import { SheetFrame } from "../ui/sheet-frame";
import { type } from "../ui/type";

const TAG_HEIGHT = 36;

export function VariantTrigger({
  name,
  open,
  onPress,
}: {
  readonly name: string;
  readonly open: boolean;
  readonly onPress: () => void;
}) {
  const { palette } = useTheme();

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={messages.freePlay.variant.triggerAria(name)}
      accessibilityState={{ expanded: open }}
      hitSlop={(touchTargetMin - TAG_HEIGHT) / 2}
      onPress={onPress}
    >
      {({ pressed }) => (
        <Raised
          offset={shadows.sm}
          shadowColor={alpha(palette.ink, 0.1)}
          travel={1}
          pressed={pressed}
          faceStyle={{
            flexDirection: "row",
            alignItems: "center",
            gap: spacing[2],
            minHeight: TAG_HEIGHT,
            paddingVertical: spacing[1],
            paddingHorizontal: spacing[3],
            backgroundColor: palette.paperCard,
            borderWidth: 1,
            borderColor: palette.line,
          }}
        >
          <Text style={[type.button, { color: palette.ink }]}>{name}</Text>
          <View
            style={{
              width: 7.5,
              height: 7.5,
              borderRightWidth: 1.5,
              borderBottomWidth: 1.5,
              borderColor: palette.ink,
              transform: [{ translateY: -2 }, { rotate: "45deg" }],
            }}
          />
        </Raised>
      )}
    </Pressable>
  );
}

export function VariantSheet({
  game,
  choice,
  rules,
  visible,
  onClose,
}: {
  readonly game: Game;
  readonly choice: Choice;
  readonly rules: string;
  readonly visible: boolean;
  readonly onClose: () => void;
}) {
  const { palette } = useTheme();

  return (
    <SheetFrame
      name="variant"
      visible={visible}
      accent={game}
      onClose={onClose}
    >
      <View style={{ gap: spacing[3] }}>
        <Text
          accessibilityRole="header"
          style={[type.kicker, { color: palette.ink2 }]}
        >
          {choice.label}
        </Text>
        <ChoiceChips
          accent={game}
          choice={{
            ...choice,
            onSelect: (key) => {
              choice.onSelect(key);
              onClose();
            },
          }}
        />
        <Text
          style={[
            type.body,
            { fontSize: 15, lineHeight: 23, color: palette.ink2 },
          ]}
        >
          {rules}
        </Text>
      </View>
    </SheetFrame>
  );
}
