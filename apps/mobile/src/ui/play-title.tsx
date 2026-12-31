import type { Accent } from "@miolos/ui/accents";
import { spacing, touchTargetMin } from "@miolos/ui/tokens";
import { useState, type ReactNode } from "react";
import { Pressable, View } from "react-native";

import { useTheme } from "../theme";
import { RulesSheet } from "./rules-sheet";
import { type } from "./type";
import { BoardText, Text, useTextFit } from "./text";

const RING = 24;

export interface OwnedRules {
  readonly open: boolean;
  readonly onOpen: () => void;
}

export function PlayTitle({
  title,
  rules,
  rulesLabel,
  accent,
  children,
}: {
  readonly title: string;
  readonly rules: string | OwnedRules;
  readonly rulesLabel: string;
  readonly accent: Accent;
  readonly children?: ReactNode;
}) {
  const { palette } = useTheme();
  const { stacked } = useTextFit();
  const [openHere, setOpenHere] = useState(false);
  const open = typeof rules === "string" ? openHere : rules.open;
  const color = open ? palette.ink : palette.ink2;

  return (
    <View
      style={{
        flexDirection: "row",
        flexWrap: stacked ? "wrap" : "nowrap",
        alignItems: "baseline",
        gap: spacing[3],
      }}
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
          typeof rules === "string"
            ? () => {
                setOpenHere(true);
              }
            : rules.onOpen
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
        {/* Out of the flow: Yoga adds text in here to the row's baseline height,
            3.5 dp too much on the first layout, so the board jumped (#524). */}
        <BoardText style={[type.tip, { position: "absolute", color }]}>
          i
        </BoardText>
      </Pressable>
      {children}
      {typeof rules === "string" ? (
        <RulesSheet
          visible={open}
          text={rules}
          accent={accent}
          onClose={() => {
            setOpenHere(false);
          }}
        />
      ) : null}
    </View>
  );
}
