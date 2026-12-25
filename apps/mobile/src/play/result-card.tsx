import type { Game } from "@miolos/core";
import { radii, shadows, spacing } from "@miolos/ui/tokens";
import type { ReactNode } from "react";
import { Text, View } from "react-native";

import { accentTint, useTheme } from "../theme";
import { Desk } from "../ui/desk";
import { Raised } from "../ui/raised";
import { type } from "../ui/type";
import { Stamp } from "./stamp";

const MAX_WIDTH = 460;
const MARGIN = spacing[5];
const PADDING = spacing[7];
const BORDER = 1;

export const resultCardRoom = (windowWidth: number) =>
  Math.min(windowWidth - 2 * MARGIN, MAX_WIDTH) - 2 * (PADDING + BORDER);

export function ResultCard({
  game,
  stamp,
  lost,
  still,
  children,
}: {
  readonly game: Game;
  readonly stamp: string;
  readonly lost: boolean;
  readonly still?: boolean;
  readonly children: ReactNode;
}) {
  const { palette } = useTheme();

  return (
    <Desk>
      <View style={{ flex: 1, justifyContent: "center", padding: MARGIN }}>
        <View
          style={{
            alignSelf: "center",
            width: "100%",
            maxWidth: MAX_WIDTH,
            transform: [{ rotate: "-0.5deg" }],
          }}
        >
          <Raised
            offset={shadows.lg}
            shadowColor={accentTint(palette, game, 0.2)}
            faceStyle={{
              alignItems: "center",
              paddingTop: spacing[11],
              paddingHorizontal: PADDING,
              paddingBottom: PADDING,
              backgroundColor: palette.paperCard,
              borderWidth: BORDER,
              borderColor: palette.line,
            }}
          >
            <View style={{ marginVertical: spacing[8] }}>
              <Stamp
                accent={game}
                outcome={lost ? "lost" : "won"}
                still={still}
              >
                {stamp}
              </Stamp>
            </View>
            {children}
          </Raised>
          <View
            testID="tape"
            aria-hidden
            style={{
              position: "absolute",
              top: -12,
              left: "50%",
              marginLeft: -39,
              width: 78,
              height: 26,
              borderRadius: radii.tape,
              backgroundColor: accentTint(palette, game, 0.32),
              transform: [{ rotate: "-3deg" }],
            }}
          />
        </View>
      </View>
    </Desk>
  );
}

export function ResultLine({ children }: { readonly children: string }) {
  const { palette } = useTheme();

  return (
    <Text
      style={[
        type.note,
        {
          marginTop: spacing[4],
          letterSpacing: type.note.fontSize * 0.14,
          textTransform: "uppercase",
          textAlign: "center",
          color: palette.ink2,
        },
      ]}
    >
      {children}
    </Text>
  );
}
