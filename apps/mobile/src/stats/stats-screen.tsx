import { messages } from "@miolos/play/i18n";
import { platform } from "@miolos/play/platform";
import { DAY_GAMES } from "@miolos/play/play/day-games";
import { flushPendingCompletions } from "@miolos/play/play/sync";
import { hasNoResults } from "@miolos/play/stats/game-stats";
import { useFullDays } from "@miolos/play/stats/use-full-days";
import { useStats } from "@miolos/play/stats/use-stats";
import { useStatsCalendar } from "@miolos/play/stats/use-stats-calendar";
import { spacing } from "@miolos/ui/tokens";
import { useCallback, useEffect, useState } from "react";
import { View } from "react-native";

import { FailureCard } from "../day/failure-card";
import { failure } from "../platform/network";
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
  const stats = useStats();
  const fullDays = useFullDays();
  const calendar = useStatsCalendar();
  const { palette } = useTheme();
  const failed = stats === null || fullDays === null || calendar === null;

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

  if (failed) {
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

  const empty = stats !== undefined && hasNoResults(stats);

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
            count={fullDays?.dates.length}
            tilt={-0.6}
          />
          <SummaryCount
            words={messages.stats.perfectDays}
            count={stats?.perfectDays}
            tilt={0.5}
          />
        </View>
      )}
      <Medals />
      {empty ? null : (
        <View style={{ marginTop: 26, gap: spacing[5] }}>
          {DAY_GAMES.map((game, place) => (
            <GameStatsCard key={game} game={game} place={place} stats={stats} />
          ))}
        </View>
      )}
      <StatsCalendar calendar={calendar} fullDates={fullDays?.dates} />
    </>
  );
}
