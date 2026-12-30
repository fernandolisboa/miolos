import { calendarDateString } from "@miolos/core";
import { monthOf } from "@miolos/play/archive/calendar";
import {
  formatMonth,
  formatTitleDate,
  messages,
  routes,
} from "@miolos/play/i18n";
import { spacing, touchTargetMin } from "@miolos/ui/tokens";
import { useLocalSearchParams } from "expo-router";
import { useCallback } from "react";
import { View } from "react-native";

import { copy } from "../copy";
import { FailureCard } from "../day/failure-card";
import { useAnnouncement } from "../play/use-announcement";
import { WaitingNote } from "../play/waiting-note";
import { TO_CALENDAR, type BackTarget } from "../ui/back-link";
import { ArchivePage } from "./archive-page";
import { readArchiveDay } from "./archive-read";
import { ArchiveDayCard } from "./day-card";
import { MissingCard } from "./missing-card";
import { useArchiveRead } from "./use-archive-read";

export function ArchiveDayScreen() {
  const { data } = useLocalSearchParams<{ data: string }>();
  return <ArchivedDay key={data} data={data} />;
}

function ArchivedDay({ data }: { readonly data: string }) {
  const read = useCallback(() => readArchiveDay(data), [data]);
  const { answer, retry } = useArchiveRead(read);
  useAnnouncement(answer === undefined ? copy.archive.loading : null);
  const date = calendarDateString.safeParse(data).data;

  return (
    <ArchivePage
      back={date === undefined ? TO_CALENDAR : toMonth(date)}
      kicker={messages.archive.title}
      title={date === undefined ? undefined : formatTitleDate(date)}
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
          <MissingCard />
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
