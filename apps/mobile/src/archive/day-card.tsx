import type { Game } from "@miolos/core";
import { archiveCardStatus } from "@miolos/play/archive/card-status";
import { archiveGameRoute, formatLongDate, messages } from "@miolos/play/i18n";
import { useRecordSnapshot } from "@miolos/play/play/use-record-snapshot";
import { radii, shadows, spacing } from "@miolos/ui/tokens";
import { router } from "expo-router";
import { Pressable, View } from "react-native";

import { DoneChip } from "../hub/done-chip";
import { accentTint, useTheme } from "../theme";
import { Raised } from "../ui/raised";
import { type } from "../ui/type";
import { Text } from "../ui/text";

// The chip's padding and border, so it adds no height to the kicker's line.
const CHIP_OVERHANG = spacing[1] + 1.5;

export function ArchiveDayCard({
  game,
  date,
  tilt,
}: {
  readonly game: Game;
  readonly date: string;
  readonly tilt: number;
}) {
  const { palette } = useTheme();
  const snapshot = useRecordSnapshot(game, date);
  const status = snapshot.hydrated
    ? archiveCardStatus(snapshot.record)
    : "pending";
  const { day } = messages.archive;
  const { name, kicker } = messages.games[game];
  const aria = {
    pending: day.cardAria,
    completed: day.cardAriaDone,
    played: day.cardAriaPlayed,
  }[status];

  return (
    <Pressable
      testID={`archive-card-${game}`}
      accessibilityRole="link"
      accessibilityLabel={aria(name, formatLongDate(date))}
      onPress={() => {
        router.push(archiveGameRoute(date, game));
      }}
      style={{ transform: [{ rotate: `${tilt}deg` }] }}
    >
      <Raised
        offset={shadows.md}
        shadowColor={accentTint(palette, game, 0.22)}
        faceStyle={{
          paddingTop: spacing[6],
          paddingHorizontal: spacing[5],
          paddingBottom: spacing[5],
          backgroundColor: palette.paperCard,
          borderWidth: 1,
          borderColor: palette.line,
        }}
      >
        <View
          style={{
            flexDirection: "row",
            alignItems: "center",
            justifyContent: "space-between",
            gap: spacing[3],
          }}
        >
          <Text style={[type.kicker, { flexShrink: 1, color: palette.ink2 }]}>
            {kicker}
          </Text>
          {status === "pending" ? null : (
            <View style={{ marginVertical: -CHIP_OVERHANG }}>
              <DoneChip game={game}>
                {status === "completed" ? day.done : day.played}
              </DoneChip>
            </View>
          )}
        </View>
        <Text
          style={[
            type.archiveGame,
            { marginTop: spacing[2], color: palette.ink },
          ]}
        >
          {name}
        </Text>
      </Raised>
      <View
        aria-hidden
        style={{
          position: "absolute",
          top: -7,
          left: "50%",
          marginLeft: -36,
          width: 72,
          height: 14,
          borderRadius: radii.tape,
          backgroundColor: accentTint(palette, game, 0.32),
          transform: [{ rotate: "-4deg" }],
        }}
      />
    </Pressable>
  );
}
