import { accentKey, inkOnAccent, type Accent } from "@miolos/ui/accents";
import {
  shadows,
  spacing,
  touchTargetMin,
  type Palette,
} from "@miolos/ui/tokens";
import { Pressable, Text, View, type ViewStyle } from "react-native";

import { accentTint, useTheme } from "../theme";
import { Raised } from "./raised";
import { type } from "./type";

type ButtonProps = {
  readonly label: string;
  readonly disabled?: boolean;
  readonly onPress: () => void;
} & (
  | { readonly variant: "accent"; readonly accent: Accent }
  | { readonly variant: "ink" | "paper" | "quiet" }
);

interface Look {
  readonly face: ViewStyle;
  readonly ink: string;
  readonly shadow: string;
  readonly offset: number;
  readonly travel: number;
  readonly dimmed: number;
  readonly label?: ViewStyle;
}

function lookOf(props: ButtonProps, palette: Palette): Look {
  const raised = { offset: shadows.sm, travel: 1, dimmed: 1 };

  switch (props.variant) {
    case "accent": {
      const fill = palette[accentKey[props.accent]];
      const frame = {
        borderWidth: 1.5,
        paddingVertical: spacing[3],
        paddingHorizontal: spacing[5],
      };
      // Fill, border and label all change, so the state survives grayscale.
      return props.disabled
        ? {
            ...raised,
            offset: 0,
            face: {
              ...frame,
              backgroundColor: palette.paperCard,
              borderColor: palette.line,
            },
            ink: palette.ink2,
            shadow: palette.line,
          }
        : {
            ...raised,
            face: { ...frame, backgroundColor: fill, borderColor: fill },
            ink: palette[inkOnAccent[props.accent]],
            shadow: accentTint(palette, props.accent, 0.25),
          };
    }
    case "ink":
      return {
        ...raised,
        face: {
          minHeight: 52,
          paddingVertical: spacing[2],
          paddingHorizontal: spacing[4],
          backgroundColor: palette.ink,
        },
        ink: palette.paperDesk,
        shadow: palette.line,
        dimmed: 0.6,
      };
    case "paper":
      return {
        ...raised,
        face: {
          minHeight: 52,
          paddingVertical: 14,
          paddingHorizontal: spacing[4],
          backgroundColor: palette.paperCard,
          borderWidth: 1,
          borderColor: palette.line,
        },
        ink: palette.ink,
        shadow: palette.line,
        dimmed: 0.55,
      };
    case "quiet":
      return {
        offset: 0,
        travel: 0,
        face: { paddingVertical: spacing[3], paddingHorizontal: spacing[2] },
        ink: palette.ink,
        shadow: palette.line,
        dimmed: 0.6,
        label: {
          borderBottomWidth: 2,
          borderBottomColor: palette.line,
          paddingBottom: 2,
        },
      };
  }
}

export function Button(props: ButtonProps) {
  const { palette } = useTheme();
  const { label, disabled = false, onPress } = props;
  const look = lookOf(props, palette);

  return (
    <Pressable accessibilityRole="button" disabled={disabled} onPress={onPress}>
      {({ pressed }) => (
        // Android fades each layer alone without the offscreen pass, and that pass
        // clips to this view, so its bounds take in the shadow.
        <View
          needsOffscreenAlphaCompositing={disabled}
          style={{
            opacity: disabled ? look.dimmed : 1,
            paddingRight: look.offset,
            paddingBottom: look.offset,
            marginRight: -look.offset,
            marginBottom: -look.offset,
          }}
        >
          <Raised
            offset={look.offset}
            shadowColor={look.shadow}
            travel={look.travel}
            pressed={pressed}
            faceStyle={[
              {
                minHeight: touchTargetMin,
                alignItems: "center",
                justifyContent: "center",
              },
              look.face,
            ]}
          >
            <View style={look.label}>
              <Text style={[type.button, { color: look.ink }]}>{label}</Text>
            </View>
          </Raised>
        </View>
      )}
    </Pressable>
  );
}
