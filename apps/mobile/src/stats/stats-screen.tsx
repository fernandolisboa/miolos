import { messages } from "@miolos/play/i18n";
import { platform } from "@miolos/play/platform";
import { DAY_GAMES } from "@miolos/play/play/day-games";
import { flushPendingCompletions } from "@miolos/play/play/sync";
import { useStatistics } from "@miolos/play/stats/use-statistics";
import { spacing, touchTargetMin } from "@miolos/ui/tokens";
import { useCallback, useEffect, useState } from "react";
import { View } from "react-native";

import { FailureCard } from "../day/failure-card";
import { failure } from "../platform/network";
import { useAnnouncement } from "../play/use-announcement";
import { WaitingNote } from "../play/waiting-note";
import { alpha, useTheme } from "../theme";
import { MessageCard } from "../ui/message-card";
import { PageFrame } from "../ui/page-frame";
import { GameStatsCard } from "./game-card";
import { Medals } from "./medals";
import { StatsCalendar } from "./stats-calendar";
import { SummaryCount } from "./summary-count";

export function StatsScreen() {
  const [attempt, setAttempt] = useState(0);
  const retry = useCallback(() => {
    setAttempt((past) => past + 1);
  }, []);

  return (
    <PageFrame title={messages.stats.title}>
      <Statistics key={attempt} onRetry={retry} />
    </PageFrame>
  );
}

function Statistics({ onRetry }: { readonly onRetry: () => void }) {
  const statistics = useStatistics();
  const { palette } = useTheme();
  const failed = statistics === null;
  useAnnouncement(statistics === undefined ? messages.stats.loading : null);

  useEffect(
    () =>
      failed
        ? platform().lifecycle.listen("online", () => {
            // A game finished offline has to be in the numbers it is about to read.
            void flushPendingCompletions().finally(onRetry);
          })
        : undefined,
    [failed, onRetry],
  );

  if (statistics === null) {
    return (
      <View style={{ marginTop: 26 }}>
        <FailureCard
          because={failure()}
          texts={{ serverFault: messages.stats.fault }}
          onRetry={onRetry}
        />
      </View>
    );
  }

  if (statistics === undefined) {
    return (
      <View style={{ marginTop: 26, minHeight: 3 * touchTargetMin }}>
        <WaitingNote>{messages.stats.loading}</WaitingNote>
      </View>
    );
  }

  const { stats, fullDates, calendar, medals, empty } = statistics;
  return (
    <>
      {empty ? (
        <View style={{ marginTop: 26 }}>
          <MessageCard
            title={messages.stats.empty.title}
            body={messages.stats.empty.body}
            shadowColor={alpha(palette.accentApp, 0.22)}
          />
        </View>
      ) : (
        <View
          style={{
            flexDirection: "row",
            flexWrap: "wrap",
            gap: spacing[4],
            marginTop: spacing[6],
          }}
        >
          <SummaryCount
            words={messages.stats.fullDays}
            count={fullDates.length}
            tilt={-0.6}
          />
          <SummaryCount
            words={messages.stats.perfectDays}
            count={stats.perfectDays}
            tilt={0.5}
          />
        </View>
      )}
      <Medals medals={medals} />
      {empty ? null : (
        <View style={{ marginTop: 26, gap: spacing[5] }}>
          {DAY_GAMES.map((game, place) => (
            <GameStatsCard key={game} game={game} place={place} stats={stats} />
          ))}
        </View>
      )}
      <StatsCalendar calendar={calendar} fullDates={fullDates} />
    </>
  );
}
