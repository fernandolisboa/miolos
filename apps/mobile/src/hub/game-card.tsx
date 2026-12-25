import type { Game } from "@miolos/core";
import { doneView } from "@miolos/play/hub/done-summary";
import { messages, playRoutes } from "@miolos/play/i18n";
import type { DayEntry } from "@miolos/play/play/day-state";
import { spacing, touchTargetMin } from "@miolos/ui/tokens";
import { router } from "expo-router";
import { Pressable, Text, View } from "react-native";

import { useTheme } from "../theme";
import { AccentLink } from "../ui/accent-link";
import { TapedCard } from "../ui/taped-card";
import { type } from "../ui/type";
import { DoneChip, DoneResult } from "./done-chip";
import { GameThumbnail } from "./game-thumbnail";

const TILTS = [
  { tilt: -0.8, tapeTilt: -4 },
  { tilt: 0.6, tapeTilt: 3 },
  { tilt: -0.5, tapeTilt: -3 },
  { tilt: 0.9, tapeTilt: 5 },
  { tilt: -0.6, tapeTilt: -5 },
  { tilt: 0.5, tapeTilt: 3 },
];

export function GameCard({
  game,
  place,
  wide,
  entry,
}: {
  readonly game: Game;
  readonly place: number;
  readonly wide: boolean;
  readonly entry: DayEntry | undefined;
}) {
  const { palette } = useTheme();
  const { name, kicker, description } = messages.games[game];
  const { tilt, tapeTilt } = TILTS[place % TILTS.length]!;
  const textAlign = wide ? "left" : "center";

  return (
    <View testID={`card-${game}`} style={{ flex: 1 }}>
      <TapedCard
        accent={game}
        tilt={wide ? tilt / 2 : tilt}
        tapeTilt={tapeTilt}
        row={wide}
      >
        <GameThumbnail game={game} />
        <View
          style={[
            { alignSelf: "stretch", gap: 5 },
            wide ? { flex: 1 } : { flexGrow: 1 },
          ]}
        >
          <Text
            style={[
              type.kicker,
              {
                letterSpacing: type.kicker.fontSize * 0.14,
                textAlign,
                color: palette.ink2,
              },
            ]}
          >
            {kicker}
          </Text>
          <Text
            accessibilityRole="header"
            style={[type.cardTitle, { textAlign, color: palette.ink }]}
          >
            {name}
          </Text>
          {wide ? (
            <Text style={[type.tagline, { color: palette.ink2 }]}>
              {description}
            </Text>
          ) : null}
          <View
            style={{
              minHeight: touchTargetMin + spacing[2],
              marginTop: "auto",
              paddingTop: spacing[2],
              alignItems: wide ? "flex-start" : "stretch",
            }}
          >
            {entry === undefined ? null : entry.status === "pending" ? (
              <AccentLink
                accent={game}
                label={messages.hoje.playCtaShort}
                accessibilityLabel={`${messages.hoje.playCtaShort} ${name}`}
                onPress={() => {
                  router.push(playRoutes[game]);
                }}
              />
            ) : (
              <DoneLink game={game} entry={entry} />
            )}
          </View>
        </View>
      </TapedCard>
    </View>
  );
}

function DoneLink({
  game,
  entry,
}: {
  readonly game: Game;
  readonly entry: DayEntry;
}) {
  const { chip, result, label } = doneView(game, entry);

  return (
    <Pressable
      accessibilityRole="link"
      accessibilityLabel={label}
      onPress={() => {
        router.push(playRoutes[game]);
      }}
      style={{
        flexDirection: "row",
        minHeight: touchTargetMin,
        alignItems: "center",
        justifyContent: "center",
        gap: spacing[2],
      }}
    >
      <DoneChip game={game}>{chip}</DoneChip>
      {result === undefined ? null : <DoneResult>{result}</DoneResult>}
    </Pressable>
  );
}
