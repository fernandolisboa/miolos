import { BINAIRO_DIGITS, isActiveDigit } from "@miolos/play/binairo/digits";
import type { PaintMode } from "@miolos/play/binairo/state";
import { shadows } from "@miolos/ui/tokens";
import { memo } from "react";
import { Pressable, Text, View } from "react-native";

import { accentTint, useTheme } from "../theme";
import { Raised } from "../ui/raised";
import { type } from "../ui/type";

export const DIGITS_HEIGHT = 56;

export const DigitButtons = memo(function DigitButtons({
  paint,
  onToggle,
}: {
  readonly paint?: PaintMode;
  readonly onToggle?: (value: 0 | 1) => void;
}) {
  const { palette } = useTheme();

  return (
    <View style={{ flexDirection: "row", gap: 10 }}>
      {BINAIRO_DIGITS.map(({ value, label, aria }) => {
        const active = paint !== undefined && isActiveDigit(paint, value);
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
});
