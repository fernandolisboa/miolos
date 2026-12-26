import type { Game } from "@miolos/core";
import { monthOf } from "@miolos/play/archive/calendar";
import { lateNote } from "@miolos/play/archive/late-note";
import {
  archiveDayRoute,
  formatDayNumber,
  formatLongDate,
  formatMonth,
  messages,
  routes,
} from "@miolos/play/i18n";
import { useRecordSnapshot } from "@miolos/play/play/use-record-snapshot";
import { accentKey } from "@miolos/ui/accents";
import { spacing, touchTargetMin } from "@miolos/ui/tokens";
import { router, type Href } from "expo-router";
import { Pressable, Text, View } from "react-native";

import { RevealedWords } from "../play/revealed-words";
import { EndingFlourish } from "../play/stamp";
import { useAnnouncement } from "../play/use-announcement";
import { useTheme } from "../theme";
import { Desk } from "../ui/desk";
import { type } from "../ui/type";

const STAMP = 150;

const { archive } = messages;

export function LateResult({
  game,
  date,
  outcome,
  alreadyConcluded,
  fresh,
}: {
  readonly game: Game;
  readonly date: string;
  readonly outcome: "won" | "lost";
  readonly alreadyConcluded: boolean;
  readonly fresh: boolean;
}) {
  const { palette } = useTheme();
  const snapshot = useRecordSnapshot(game, date);
  const record = snapshot.hydrated ? snapshot.record : undefined;
  const word = record?.game === "termo" ? record.answer : undefined;
  const title =
    outcome === "won" ? archive.result.wonTitle : archive.result.lostTitle;
  const longDate = formatLongDate(date);
  const month = formatMonth(`${monthOf(date)}-01`);
  useAnnouncement(fresh ? title : null);

  return (
    <Desk>
      <View
        testID="late-result"
        style={{
          flexGrow: 1,
          alignItems: "center",
          justifyContent: "center",
          gap: spacing[6],
          paddingVertical: spacing[8],
          paddingHorizontal: spacing[5],
        }}
      >
        <Text
          accessibilityRole="header"
          style={[
            type.screenTitle,
            { textAlign: "center", color: palette.ink },
          ]}
        >
          {title}
        </Text>
        <EndingFlourish accent={game} outcome={outcome} still={!fresh}>
          <View
            aria-hidden
            style={{
              width: STAMP,
              height: STAMP,
              alignItems: "center",
              justifyContent: "center",
              borderWidth: 3,
              borderColor: palette[accentKey[game]],
              borderRadius: STAMP / 2,
              transform: [{ rotate: "-6deg" }],
            }}
          >
            <Text style={[type.kicker, { color: palette.ink2 }]}>
              {archive.result.stampLabel}
            </Text>
            <Text style={[type.lateDay, { color: palette.ink }]}>
              {formatDayNumber(date)}
            </Text>
            <Text
              style={[
                type.tagline,
                { textAlign: "center", color: palette.ink2 },
              ]}
            >
              {month}
            </Text>
          </View>
        </EndingFlourish>
        <Text style={[type.body, { textAlign: "center", color: palette.ink2 }]}>
          {lateNote(snapshot, alreadyConcluded)}
        </Text>
        {word === undefined ? null : (
          <RevealedWords lead={archive.result.wordLead} words={[word]} />
        )}
        <View
          style={{
            flexDirection: "row",
            flexWrap: "wrap",
            justifyContent: "center",
            columnGap: spacing[6],
          }}
        >
          <LateLink
            href={archiveDayRoute(date)}
            label={archive.backToDay(longDate)}
            accessibilityLabel={archive.backToDayAria(longDate)}
          />
          <LateLink
            href={routes.archive}
            label={archive.backToMonth(month)}
            accessibilityLabel={archive.backToMonthAria(month)}
          />
        </View>
      </View>
    </Desk>
  );
}

function LateLink({
  href,
  label,
  accessibilityLabel,
}: {
  readonly href: Href;
  readonly label: string;
  readonly accessibilityLabel: string;
}) {
  const { palette } = useTheme();

  return (
    <Pressable
      accessibilityRole="link"
      accessibilityLabel={accessibilityLabel}
      onPress={() => {
        router.dismissTo(href);
      }}
      style={{ minHeight: touchTargetMin, justifyContent: "center" }}
    >
      <Text
        style={[
          type.button,
          {
            color: palette.ink,
            borderBottomWidth: 2,
            borderColor: palette.line,
          },
        ]}
      >
        {label}
      </Text>
    </Pressable>
  );
}
