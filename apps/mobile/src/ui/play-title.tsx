import type { Accent } from "@miolos/ui/accents";
import { spacing, touchTargetMin } from "@miolos/ui/tokens";
import { useState, type ReactNode } from "react";
import { Pressable, Text, View } from "react-native";

import { useTheme } from "../theme";
import { RulesSheet } from "./rules-sheet";
import { type } from "./type";

const RING = 24;

export function PlayTitle({
  title,
  rules,
  rulesLabel,
  accent,
  onRules,
  children,
}: {
  readonly title: string;
  readonly rules: string;
  readonly rulesLabel: string;
  readonly accent: Accent;
  readonly onRules?: (() => void) | undefined;
  readonly children?: ReactNode;
}) {
  const { palette } = useTheme();
  const [open, setOpen] = useState(false);
  const color = open ? palette.ink : palette.ink2;

  return (
    <View
      style={{ flexDirection: "row", alignItems: "baseline", gap: spacing[3] }}
    >
      <Text
        accessibilityRole="header"
        style={[type.playTitle, { flexShrink: 1, color: palette.ink }]}
      >
        {title}
      </Text>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={rulesLabel}
        accessibilityState={{ expanded: open }}
        hitSlop={(touchTargetMin - RING) / 2}
        onPress={
          onRules ??
          (() => {
            setOpen(true);
          })
        }
        style={{
          alignSelf: "center",
          marginRight: "auto",
          width: RING,
          height: RING,
          alignItems: "center",
          justifyContent: "center",
          borderWidth: 1.5,
          borderColor: color,
          borderRadius: RING / 2,
        }}
      >
        <Text style={[type.tip, { color }]}>i</Text>
      </Pressable>
      {children}
      {onRules === undefined ? (
        <RulesSheet
          visible={open}
          text={rules}
          accent={accent}
          onClose={() => {
            setOpen(false);
          }}
        />
      ) : null}
    </View>
  );
}
