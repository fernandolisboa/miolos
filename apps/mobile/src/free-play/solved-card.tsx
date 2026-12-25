import type { Game } from "@miolos/core";
import { choiceLabel, type Choice } from "@miolos/play/free-play/choice";
import { messages, routes } from "@miolos/play/i18n";
import { radii, shadows, spacing, touchTargetMin } from "@miolos/ui/tokens";
import { router } from "expo-router";
import type { ReactNode } from "react";
import { Pressable, Text, View } from "react-native";

import { Stamp } from "../play/stamp";
import { useAnnouncement } from "../play/use-announcement";
import { accentTint, useTheme } from "../theme";
import { Button } from "../ui/button";
import { Desk } from "../ui/desk";
import { Raised } from "../ui/raised";
import { type } from "../ui/type";

const MAX_WIDTH = 460;
const MARGIN = spacing[5];
const PADDING = spacing[7];
const BORDER = 1;
const WORD_SIZE = 34;

export const solvedCardRoom = (windowWidth: number) =>
  Math.min(windowWidth - 2 * MARGIN, MAX_WIDTH) - 2 * (PADDING + BORDER);

export function FreePlaySolvedCard({
  game,
  choices = [],
  picture,
  words,
  lost = false,
  onAgain,
}: {
  readonly game: Game;
  readonly choices?: readonly Choice[];
  readonly picture?: ReactNode;
  readonly words?: readonly string[];
  readonly lost?: boolean;
  readonly onAgain: () => void;
}) {
  const { palette } = useTheme();
  const copy = messages.freePlay.solved;
  const stamp = lost ? copy.lostStamp : copy.stamp;
  useAnnouncement(stamp);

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
              <Stamp accent={game} outcome={lost ? "lost" : "won"}>
                {stamp}
              </Stamp>
            </View>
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
              {copy.modeLine(
                messages.freePlay.modeTag,
                messages.games[game].name,
                ...choices.map(choiceLabel),
              )}
            </Text>
            {picture === undefined ? null : (
              <View style={{ marginTop: spacing[6] }}>{picture}</View>
            )}
            {words === undefined ? null : <Words words={words} />}
            <View
              style={{
                width: "100%",
                maxWidth: 300,
                gap: spacing[3],
                marginTop: spacing[7],
              }}
            >
              <Button
                variant="accent"
                accent={game}
                label={copy.again[game]}
                onPress={onAgain}
              />
              <Pressable
                accessibilityRole="link"
                accessibilityLabel={messages.freePlay.backToIndexAria}
                onPress={() => {
                  router.dismissTo(routes.freePlay);
                }}
                style={{
                  minHeight: touchTargetMin,
                  alignItems: "center",
                  justifyContent: "center",
                  paddingVertical: spacing[3],
                  paddingHorizontal: spacing[6],
                  borderWidth: 1.5,
                  borderColor: palette.ink,
                  borderRadius: radii.base,
                }}
              >
                <Text style={[type.button, { color: palette.ink }]}>
                  {copy.backToIndex}
                </Text>
              </Pressable>
              <Pressable
                accessibilityRole="link"
                hitSlop={spacing[3]}
                onPress={() => {
                  router.dismissTo(routes.home);
                }}
                style={{
                  alignSelf: "center",
                  marginTop: spacing[2],
                  paddingBottom: 2,
                  borderBottomWidth: 1,
                  borderBottomColor: palette.line,
                }}
              >
                <Text style={[type.body, { color: palette.ink2 }]}>
                  {copy.backHome}
                </Text>
              </Pressable>
            </View>
          </Raised>
          <View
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

function Words({ words }: { readonly words: readonly string[] }) {
  const { palette } = useTheme();
  const copy = messages.freePlay.solved;

  return (
    <View
      style={{
        alignItems: "center",
        gap: spacing[1],
        marginTop: spacing[6],
      }}
    >
      <Text style={[type.body, { color: palette.ink2 }]}>
        {words.length === 1 ? copy.wordLead : copy.wordsLead}
      </Text>
      {words.map((word) => (
        <Text
          key={word}
          style={[
            type.digitKey,
            {
              fontSize: WORD_SIZE,
              lineHeight: WORD_SIZE * 1.5,
              letterSpacing: WORD_SIZE * 0.06,
              color: palette.ink,
            },
          ]}
        >
          {word}
        </Text>
      ))}
    </View>
  );
}
