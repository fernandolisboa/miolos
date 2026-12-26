import { calendarDateString } from "@miolos/core";
import { monthOf } from "@miolos/play/archive/calendar";
import {
  formatLongDate,
  formatMonth,
  messages,
  routes,
} from "@miolos/play/i18n";
import { spacing, touchTargetMin } from "@miolos/ui/tokens";
import { router, useLocalSearchParams } from "expo-router";
import { useCallback } from "react";
import { Pressable, Text, View } from "react-native";

import { copy } from "../copy";
import { FailureCard } from "../day/failure-card";
import { useAnnouncement } from "../play/use-announcement";
import { WaitingNote } from "../play/waiting-note";
import { alpha, useTheme } from "../theme";
import type { BackTarget } from "../ui/back-link";
import { MessageCard } from "../ui/message-card";
import { type } from "../ui/type";
import { ArchivePage } from "./archive-page";
import { readArchiveDay } from "./archive-read";
import { ArchiveDayCard } from "./day-card";
import { useArchiveRead } from "./use-archive-read";

const TO_CALENDAR: BackTarget = {
  href: routes.archive,
  label: messages.archive.backToIndex,
  accessibilityLabel: messages.archive.backToIndexAria,
};

export function ArchiveDayScreen() {
  const { data } = useLocalSearchParams<{ data: string }>();
  const read = useCallback(() => readArchiveDay(data), [data]);
  const { answer, retry } = useArchiveRead(read);
  useAnnouncement(answer === undefined ? copy.archive.loading : null);
  const date = calendarDateString.safeParse(data).data;

  return (
    <ArchivePage
      back={date === undefined ? TO_CALENDAR : toMonth(date)}
      title={date === undefined ? undefined : formatLongDate(date)}
    >
      <View style={{ marginTop: spacing[8], gap: spacing[6] }}>
        {answer === undefined ? (
          <View style={{ minHeight: 3 * touchTargetMin }}>
            <WaitingNote>{copy.archive.loading}</WaitingNote>
          </View>
        ) : answer.kind === "failed" ? (
          <FailureCard
            because={answer.because}
            onRetry={retry}
            texts={copy.archive}
          />
        ) : answer.kind === "missing" || date === undefined ? (
          <Missing />
        ) : (
          answer.value.map((game, index) => (
            <ArchiveDayCard
              key={game}
              game={game}
              date={date}
              tilt={index % 2 === 0 ? -0.8 : 0.6}
            />
          ))
        )}
      </View>
    </ArchivePage>
  );
}

function toMonth(date: string): BackTarget {
  const month = formatMonth(`${monthOf(date)}-01`);
  return {
    href: routes.archive,
    label: messages.archive.backToMonth(month),
    accessibilityLabel: messages.archive.backToMonthAria(month),
  };
}

function Missing() {
  const { palette } = useTheme();

  return (
    <MessageCard
      {...copy.archive.missing}
      shadowColor={alpha(palette.ink, 0.14)}
    >
      <Pressable
        accessibilityRole="link"
        accessibilityLabel={TO_CALENDAR.accessibilityLabel}
        onPress={() => {
          router.dismissTo(TO_CALENDAR.href);
        }}
        style={{ minHeight: touchTargetMin, justifyContent: "center" }}
      >
        <Text
          style={[
            type.button,
            { color: palette.ink, textDecorationLine: "underline" },
          ]}
        >
          {TO_CALENDAR.label}
        </Text>
      </Pressable>
    </MessageCard>
  );
}
