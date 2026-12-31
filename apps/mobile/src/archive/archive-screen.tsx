import { messages } from "@miolos/play/i18n";
import { spacing } from "@miolos/ui/tokens";
import { View } from "react-native";

import { copy } from "../copy";
import { FailureCard } from "../day/failure-card";
import { useAnnouncement } from "../play/use-announcement";
import { useTheme } from "../theme";
import { TO_HOJE } from "../ui/back-link";
import { type } from "../ui/type";
import { ArchivePage } from "./archive-page";
import { readArchiveDates } from "./archive-read";
import { CalendarCard, PendingCalendar } from "./calendar-card";
import { useArchiveRead } from "./use-archive-read";
import { Text } from "../ui/text";

export function ArchiveScreen() {
  const { palette } = useTheme();
  const { answer, retry } = useArchiveRead(readArchiveDates);
  useAnnouncement(answer === undefined ? copy.archive.loading : null);
  const dates = answer?.kind === "read" ? answer.value : undefined;
  const empty = dates?.length === 0;

  return (
    <ArchivePage
      back={TO_HOJE}
      title={messages.archive.title}
      lead={empty ? undefined : messages.archive.lead}
    >
      <View style={{ marginTop: spacing[8] + spacing[2] }}>
        {answer === undefined ? (
          <PendingCalendar />
        ) : answer.kind === "failed" ? (
          <FailureCard
            because={answer.because}
            onRetry={retry}
            texts={copy.archive}
          />
        ) : dates === undefined || dates.length === 0 ? (
          <Text style={[type.body, { color: palette.ink2 }]}>
            {messages.archive.empty}
          </Text>
        ) : (
          <CalendarCard dates={dates} />
        )}
      </View>
    </ArchivePage>
  );
}
