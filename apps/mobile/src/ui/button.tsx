import { accentKey, inkOnAccent, type Accent } from "@miolos/ui/accents";
import {
  shadows,
  spacing,
  touchTargetMin,
  type Palette,
} from "@miolos/ui/tokens";
import type { Ref } from "react";
import {
  Pressable,
  useWindowDimensions,
  View,
  type HostInstance,
  type ViewStyle,
} from "react-native";

import { accentTint, useTheme } from "../theme";
import { Raised } from "./raised";
import { type } from "./type";
import { Text, useTextFit } from "./text";

type ButtonProps = {
  readonly ref?: Ref<HostInstance>;
  readonly label: string;
  readonly accessibilityLabel?: string;
  readonly disabled?: boolean;
  readonly onPress: () => void;
} & (
  | {
      readonly variant: "accent";
      readonly accent: Accent;
      readonly badge?: string;
      readonly tall?: boolean;
    }
  | { readonly variant: "ink" | "paper" | "outline" | "quiet" | "confirm" }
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

const BADGE = 22;

function lookOf(props: ButtonProps, palette: Palette, tight: boolean): Look {
  const raised = { offset: shadows.sm, travel: 1, dimmed: 1 };

  switch (props.variant) {
    case "accent": {
      const fill = palette[accentKey[props.accent]];
      const frame = {
        ...(props.tall ? { minHeight: 52 } : null),
        borderWidth: 1.5,
        paddingVertical: spacing[3],
        paddingHorizontal: tight ? spacing[3] : spacing[5],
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
    case "confirm":
      return {
        offset: 0,
        travel: 0,
        face: {
          paddingVertical: spacing[3],
          paddingHorizontal: spacing[5],
          backgroundColor: palette.ink,
        },
        ink: palette.paperCard,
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
    case "outline":
      return {
        offset: 0,
        travel: 0,
        face: {
          paddingVertical: spacing[3],
          paddingHorizontal: spacing[5],
          backgroundColor: palette.paperCard,
          borderWidth: 1.5,
          borderColor: palette.ink,
        },
        ink: palette.ink,
        shadow: palette.line,
        dimmed: 0.6,
      };
    case "quiet":
      return {
        offset: 0,
        travel: 0,
        face: { paddingVertical: spacing[3], paddingHorizontal: spacing[2] },
        ink: props.disabled ? palette.ink2 : palette.ink,
        shadow: palette.line,
        dimmed: 1,
        label: {
          marginTop: 2,
          borderBottomWidth: 2,
          borderBottomColor: props.disabled ? "transparent" : palette.line,
        },
      };
  }
}

export function Button(props: ButtonProps) {
  const { palette } = useTheme();
  const { ref, label, accessibilityLabel, disabled = false, onPress } = props;
  const badge = props.variant === "accent" ? props.badge : undefined;
  const narrow = useWindowDimensions().width < 375;
  const badgeSide = BADGE * useTextFit().scale;
  const look = lookOf(props, palette, badge !== undefined && narrow);

  return (
    <Pressable
      ref={ref}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      disabled={disabled}
      onPress={onPress}
    >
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
                flexDirection: "row",
                minHeight: touchTargetMin,
                alignItems: "center",
                justifyContent: "center",
              },
              look.face,
            ]}
          >
            <View style={[{ flexShrink: 1 }, look.label]}>
              <Text
                style={[type.button, { textAlign: "center", color: look.ink }]}
              >
                {label}
              </Text>
            </View>
            {badge === undefined ? null : (
              <View
                style={{
                  minWidth: badgeSide,
                  height: badgeSide,
                  marginLeft: spacing[2],
                  paddingHorizontal: 4.5,
                  alignItems: "center",
                  justifyContent: "center",
                  borderWidth: 1.5,
                  borderColor: look.ink,
                  borderRadius: badgeSide / 2,
                }}
              >
                <Text
                  style={[
                    type.button,
                    { color: look.ink, fontVariant: ["tabular-nums"] },
                  ]}
                >
                  {badge}
                </Text>
              </View>
            )}
          </Raised>
        </View>
      )}
    </Pressable>
  );
}
