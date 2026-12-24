import type { PaintMode } from "@miolos/play/binairo/state";
import { messages } from "@miolos/play/i18n";
import { shadows } from "@miolos/ui/tokens";
import { Pressable, Text, View } from "react-native";

import { accentTint, useTheme } from "../theme";
import { Raised } from "../ui/raised";
import { type } from "../ui/type";

const copy = messages.games.binairo.play.controls;

const DIGITS = [
  { value: 0, label: copy.zero, aria: copy.zeroAria },
  { value: 1, label: copy.one, aria: copy.oneAria },
] as const;

export const DIGITS_HEIGHT = 56;

export function DigitButtons({
  paint,
  onToggle,
}: {
  readonly paint?: PaintMode;
  readonly onToggle?: (value: 0 | 1) => void;
}) {
  const { palette } = useTheme();

  return (
    <View style={{ flexDirection: "row", gap: 10 }}>
      {DIGITS.map(({ value, label, aria }) => {
        const active = paint?.kind === "paint" && paint.value === value;
        return (
          <Pressable
            key={value}
            accessibilityRole="togglebutton"
            accessibilityLabel={aria}
            accessibilityState={{ checked: active }}
            disabled={onToggle === undefined}
            onPress={() => {
              onToggle?.(value);
            }}
            style={{ flex: 1 }}
          >
            {({ pressed }) => (
              <Raised
                offset={shadows.sm}
                travel={1}
                pressed={pressed}
                shadowColor={accentTint(palette, "binairo", 0.22)}
                faceStyle={{
                  height: DIGITS_HEIGHT,
                  alignItems: "center",
                  justifyContent: "center",
                  borderWidth: 1.5,
                  borderColor: palette.accentBinairo,
                  backgroundColor: active
                    ? palette.accentBinairo
                    : palette.paperCard,
                }}
              >
                <Text
                  style={[
                    type.digitKey,
                    {
                      color: active ? palette.paperDesk : palette.accentBinairo,
                    },
                  ]}
                >
                  {label}
                </Text>
              </Raised>
            )}
          </Pressable>
        );
      })}
    </View>
  );
}
