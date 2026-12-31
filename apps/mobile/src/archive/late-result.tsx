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
import { spacing } from "@miolos/ui/tokens";
import { router } from "expo-router";
import { View } from "react-native";

import { ShareButton } from "../conclusion/share-button";
import { RevealedWords } from "../play/revealed-words";
import { EndingFlourish } from "../play/stamp";
import { useAnnouncement } from "../play/use-announcement";
import { useTheme } from "../theme";
import { Desk } from "../ui/desk";
import { TextLink } from "../ui/text-link";
import { type } from "../ui/type";
import { Text, useTextFit } from "../ui/text";

const STAMP = 150;

// The share button may come a moment later, and must not push the links down.
const SHARE_ROOM = 52 + spacing[2] + 21;

const { archive } = messages;

export function LateResult({
  game,
  date,
  outcome,
  alreadyConcluded,
  word,
  fresh,
}: {
  readonly game: Game;
  readonly date: string;
  readonly outcome: "won" | "lost";
  readonly alreadyConcluded: boolean;
  readonly word?: string | undefined;
  readonly fresh: boolean;
}) {
  const { palette } = useTheme();
  const { scale } = useTextFit();
  const stamp = STAMP * scale;
  const snapshot = useRecordSnapshot(game, date);
  const record = snapshot.hydrated ? snapshot.record : undefined;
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
          paddingTop: spacing[8] + spacing[2],
          paddingBottom: spacing[8],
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
        <EndingFlourish accent={game} outcome={outcome} fresh={fresh}>
          <View
            aria-hidden
            style={{
              width: stamp,
              height: stamp,
              alignItems: "center",
              justifyContent: "center",
              borderWidth: 3,
              borderColor: palette[accentKey[game]],
              borderRadius: stamp / 2,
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
        <View style={{ alignSelf: "stretch", minHeight: SHARE_ROOM * scale }}>
          <ShareButton
            game={game}
            date={date}
            stored={record?.concluded ? record : undefined}
            stamp={undefined}
          />
        </View>
        <View
          style={{
            flexDirection: "row",
            flexWrap: "wrap",
            justifyContent: "center",
            columnGap: spacing[6],
          }}
        >
          <TextLink
            onPress={() => {
              router.dismissTo(archiveDayRoute(date));
            }}
            label={archive.backToDay(longDate)}
            accessibilityLabel={archive.backToDayAria(longDate)}
          />
          <TextLink
            onPress={() => {
              router.dismissTo(routes.archive);
            }}
            label={archive.backToMonth(month)}
            accessibilityLabel={archive.backToMonthAria(month)}
          />
        </View>
      </View>
    </Desk>
  );
}
