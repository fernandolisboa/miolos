import { type Accent } from "@miolos/ui/accents";
import { radii, shadows, spacing } from "@miolos/ui/tokens";
import { router, type Href } from "expo-router";
import type { ReactNode } from "react";
import { Pressable, View } from "react-native";

import { accentTint, alpha, useTheme } from "../theme";
import { Raised } from "./raised";
import { type } from "./type";
import { Text, useTextFit } from "./text";

type PaperLinkProps = {
  readonly href: Href;
  readonly kicker: string;
  readonly title: string;
  readonly lead: string;
  readonly tilt: number;
  readonly tapeTilt: number;
} & (
  | {
      readonly variant: "game";
      readonly accent: Accent;
      readonly mark: ReactNode;
    }
  | {
      readonly variant: "door";
      readonly mark: ReactNode;
      readonly markWidth: number;
    }
);

const LOOKS = {
  game: {
    face: {
      flexDirection: "row",
      alignItems: "center",
      gap: spacing[4],
      paddingVertical: spacing[4],
      paddingHorizontal: 18,
    },
    tape: { top: -9, left: 26, width: 54, height: 18 },
  },
  door: {
    face: {
      gap: 6,
      paddingTop: 22,
      paddingHorizontal: 14,
      paddingBottom: 14,
      minHeight: 168,
    },
    tape: { top: -8, left: 18, width: 46, height: 16 },
  },
} as const;

export function PaperLink(props: PaperLinkProps) {
  const { palette } = useTheme();
  const { stacked } = useTextFit();
  const { variant, href, kicker, title, lead, tilt, tapeTilt } = props;
  const door = props.variant === "door";
  const markWidth = door ? props.markWidth : 0;
  const look = LOOKS[variant];

  const words = (
    <>
      <View>
        <Text
          style={[
            type.kicker,
            {
              letterSpacing: type.kicker.fontSize * 0.14,
              color: palette.ink2,
              paddingRight: door ? markWidth + 2 : 0,
            },
          ]}
        >
          {kicker}
        </Text>
        <Text style={[type.dialogTitle, { marginTop: 2, color: palette.ink }]}>
          {title}
        </Text>
      </View>
      <Text
        style={[
          type.note,
          { marginTop: door ? 0 : spacing[1], color: palette.ink2 },
          door && { lineHeight: 18 },
        ]}
      >
        {lead}
      </Text>
    </>
  );

  return (
    <Pressable
      accessibilityRole="link"
      accessibilityLabel={door ? title : undefined}
      accessibilityHint={door ? lead : undefined}
      onPress={() => {
        router.push(href);
      }}
      style={[
        { transform: [{ rotate: `${tilt}deg` }] },
        door && !stacked && { flex: 1 },
      ]}
    >
      <Raised
        grow={door && !stacked}
        offset={shadows.md}
        shadowColor={
          props.variant === "door"
            ? alpha(palette.ink, 0.14)
            : accentTint(palette, props.accent, 0.22)
        }
        faceStyle={[
          {
            backgroundColor: palette.paperCard,
            borderWidth: 1,
            borderColor: palette.line,
          },
          look.face,
        ]}
      >
        {props.variant === "door" ? (
          <View
            aria-hidden
            style={{
              position: "absolute",
              top: 6,
              right: 14,
              width: markWidth,
            }}
          >
            {props.mark}
          </View>
        ) : null}
        {door ? (
          words
        ) : (
          <>
            {props.mark}
            <View style={{ flex: 1 }}>{words}</View>
          </>
        )}
      </Raised>
      <View
        aria-hidden
        style={{
          position: "absolute",
          ...look.tape,
          borderRadius: radii.tape,
          backgroundColor:
            props.variant === "door"
              ? alpha(palette.ink, 0.16)
              : accentTint(palette, props.accent, 0.32),
          transform: [{ rotate: `${tapeTilt}deg` }],
        }}
      />
    </Pressable>
  );
}
