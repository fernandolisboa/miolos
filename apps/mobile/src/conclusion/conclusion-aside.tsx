import type { Game } from "@miolos/core";
import { messages, routes } from "@miolos/play/i18n";
import { BLANK_VALUE } from "@miolos/play/play/blank-value";
import {
  chipValue,
  DAY_CHIP_ROWS,
  nextPendingDaily,
} from "@miolos/play/play/conclusion-day";
import type { DayEntry } from "@miolos/play/play/day-state";
import { radii, shadows, spacing } from "@miolos/ui/tokens";
import { router } from "expo-router";
import type { ReactNode } from "react";
import { View } from "react-native";

import { useKnownDay } from "../day/known-day";
import { useStreak } from "../streak/streak";
import { accentTint, alpha, useTheme } from "../theme";
import { Button } from "../ui/button";
import { Raised } from "../ui/raised";
import { TextLink } from "../ui/text-link";
import { type } from "../ui/type";
import { Tape } from "./tape";
import { Text } from "../ui/text";

const { conclusion, games } = messages;

export function ConclusionAside({
  game,
  date,
  streak,
  entryOf,
  share,
}: {
  readonly game: Game;
  readonly date: string;
  readonly streak: boolean;
  readonly entryOf: (game: Game) => DayEntry;
  readonly share?: ReactNode;
}) {
  return (
    <>
      {streak ? <StreakCard /> : null}
      <DayCard ended={game} entryOf={entryOf} />
      <NextButton date={date} entryOf={entryOf} />
      {share}
      <View style={{ alignSelf: "center" }}>
        <TextLink
          label={conclusion.stats}
          onPress={() => {
            router.push(routes.stats);
          }}
        />
      </View>
    </>
  );
}

function StreakCard() {
  const { palette } = useTheme();
  const streak = useStreak();
  const { state } = useKnownDay();
  if (streak === undefined && state !== "live" && state !== "waiting") {
    return null;
  }
  const days = streak?.streak;
  const red = { color: palette.accentApp } as const;
  const label = [type.note, red, { fontSize: 14, lineHeight: 20 }];

  return (
    <View
      testID="streak-card"
      accessible={days !== undefined}
      aria-hidden={days === undefined}
      accessibilityLabel={
        days === undefined ? undefined : conclusion.streak.aria(days)
      }
      style={{ transform: [{ rotate: "1deg" }] }}
    >
      <Raised
        offset={shadows.sm}
        shadowColor={alpha(palette.accentApp, 0.25)}
        faceStyle={{
          flexDirection: "row",
          alignItems: "center",
          gap: spacing[4],
          paddingVertical: spacing[4],
          paddingHorizontal: 18,
          backgroundColor: palette.paperCard,
          borderWidth: 1.5,
          borderColor: palette.accentApp,
        }}
      >
        <Text
          style={[
            type.streakNumeral,
            red,
            {
              minWidth: 24,
              fontSize: 36,
              lineHeight: 43,
              textAlign: "center",
              fontVariant: ["tabular-nums"],
            },
          ]}
        >
          {days ?? BLANK_VALUE}
        </Text>
        <View style={{ flexShrink: 1 }}>
          <Text style={label}>
            {days === undefined ? BLANK_VALUE : conclusion.streak.value(days)}
          </Text>
          {streak?.todayCounts ? (
            <Text style={[type.tagline, red, { fontSize: 14, lineHeight: 20 }]}>
              {conclusion.streak.maintained}
            </Text>
          ) : null}
        </View>
      </Raised>
      <Tape
        color={alpha(palette.accentApp, 0.3)}
        rotate="4deg"
        side={{ right: 30 }}
      />
    </View>
  );
}

function DayCard({
  ended,
  entryOf,
}: {
  readonly ended: Game;
  readonly entryOf: (game: Game) => DayEntry;
}) {
  const { palette } = useTheme();

  return (
    <View style={{ transform: [{ rotate: "-0.6deg" }] }}>
      <Raised
        offset={shadows.md}
        shadowColor={palette.line}
        faceStyle={{
          paddingVertical: spacing[4],
          paddingHorizontal: 18,
          backgroundColor: palette.paperCard,
          borderWidth: 1,
          borderColor: palette.line,
        }}
      >
        <Text
          style={[
            type.kicker,
            {
              fontFamily: type.note.fontFamily,
              letterSpacing: type.kicker.fontSize * 0.14,
              color: palette.ink2,
            },
          ]}
        >
          {conclusion.dayCard.title}
        </Text>
        <View style={{ gap: spacing[2], marginTop: spacing[3] }}>
          {DAY_CHIP_ROWS.map((row) => (
            <View
              key={row[0]}
              testID="chip-row"
              style={{
                flexDirection: "row",
                flexWrap: "wrap",
                gap: spacing[2],
              }}
            >
              {row.map((game) => (
                <DayChip
                  key={game}
                  game={game}
                  accent={ended}
                  entry={entryOf(game)}
                />
              ))}
            </View>
          ))}
        </View>
      </Raised>
    </View>
  );
}

function DayChip({
  game,
  accent,
  entry,
}: {
  readonly game: Game;
  readonly accent: Game;
  readonly entry: DayEntry;
}) {
  const { palette } = useTheme();
  const done = entry.status === "completed";

  return (
    <View
      testID={`chip-${game}`}
      accessible
      style={[
        {
          flexGrow: 1,
          flexShrink: 1,
          flexBasis: "auto",
          alignItems: "center",
          paddingVertical: 9,
          paddingHorizontal: 6,
          borderRadius: radii.base,
          borderWidth: 1.5,
        },
        done
          ? {
              backgroundColor: accentTint(palette, accent, 0.1),
              borderColor: "transparent",
            }
          : {
              borderStyle: entry.status === "played" ? "solid" : "dashed",
              borderColor: palette.line,
            },
      ]}
    >
      <Text
        style={[
          type.button,
          {
            fontSize: 12,
            lineHeight: 18,
            color: done ? palette.ink : palette.ink2,
          },
        ]}
      >
        {conclusion.dayCard.games[game]}
      </Text>
      <Text
        style={[
          type.note,
          {
            marginTop: 2,
            fontSize: 11,
            lineHeight: 17,
            fontVariant: ["tabular-nums"],
            color: palette.ink2,
          },
        ]}
      >
        {chipValue(entry)}
      </Text>
    </View>
  );
}

function NextButton({
  date,
  entryOf,
}: {
  readonly date: string;
  readonly entryOf: (game: Game) => DayEntry;
}) {
  const known = useKnownDay();
  const today = known.state === "none" ? undefined : known.day?.date;
  // A past day's next game would open today's puzzle.
  const next =
    today !== undefined && date < today ? undefined : nextPendingDaily(entryOf);

  return next === undefined ? (
    <Button
      variant="ink"
      label={conclusion.ctaHome}
      onPress={() => {
        router.dismissTo(routes.home);
      }}
    />
  ) : (
    <Button
      variant="accent"
      accent={next.game}
      tall
      label={conclusion.ctaNext(games[next.game].name)}
      onPress={() => {
        router.replace(next.route);
      }}
    />
  );
}
