import type { Game } from "@miolos/core";
import { choiceLabel, type Choice } from "@miolos/play/free-play/choice";
import { messages, routes } from "@miolos/play/i18n";
import { radii, spacing, touchTargetMin } from "@miolos/ui/tokens";
import { router } from "expo-router";
import type { ReactNode } from "react";
import { Pressable, View } from "react-native";

import { ResultCard, ResultLine } from "../play/result-card";
import { RevealedWords } from "../play/revealed-words";
import { useAnnouncement } from "../play/use-announcement";
import { useTheme } from "../theme";
import { Button } from "../ui/button";
import { type } from "../ui/type";
import { Text } from "../ui/text";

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
    <ResultCard game={game} stamp={stamp} lost={lost}>
      <ResultLine>
        {copy.modeLine(
          messages.freePlay.modeTag,
          messages.games[game].name,
          ...choices.map(choiceLabel),
        )}
      </ResultLine>
      {picture === undefined ? null : (
        <View style={{ marginTop: spacing[6] }}>{picture}</View>
      )}
      {words === undefined ? null : (
        <RevealedWords
          lead={words.length === 1 ? copy.wordLead : copy.wordsLead}
          words={words}
        />
      )}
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
    </ResultCard>
  );
}
