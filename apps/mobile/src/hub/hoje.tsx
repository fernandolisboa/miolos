import { useDayState } from "@miolos/play/play/day-state";
import { View } from "react-native";

import { copy } from "../copy";
import { NATIVE_DAILIES } from "../daily/native-dailies";
import { FailureCard } from "../day/failure-card";
import { retryKnownDay, useKnownDay, type KnownDay } from "../day/known-day";
import { Notice } from "../day/notice";
import { useAnnouncement } from "../play/use-announcement";
import { DayProgress, MetaText } from "./day-progress";
import { CardGrid, HubBoard } from "./hub-board";
import { HubPage } from "./hub-page";
import { OnboardingCard } from "./onboarding-card";

export function Hoje() {
  const known = useKnownDay();

  if (known.state === "none") {
    return (
      <HubPage>
        <View style={{ marginTop: 26 }}>
          <FailureCard because={known.because} onRetry={retryKnownDay} />
        </View>
      </HubPage>
    );
  }
  return known.day === undefined ? (
    <WaitingHub />
  ) : (
    <DayHub known={known} date={known.day.date} />
  );
}

function WaitingHub() {
  useAnnouncement(copy.daily.loadingDay);

  return (
    <HubPage meta={<MetaText>{copy.daily.loadingDay}</MetaText>}>
      <CardGrid games={NATIVE_DAILIES} />
    </HubPage>
  );
}

function DayHub({
  known,
  date,
}: {
  readonly known: KnownDay;
  readonly date: string;
}) {
  const entries = useDayState(date);

  return (
    <HubPage date={date} meta={<DayProgress entries={entries} />}>
      {known.state === "stored" ? (
        <View style={{ marginTop: 26 }}>
          <Notice
            text={
              known.because === "server"
                ? copy.serverFault.storedDay(date)
                : copy.offline.storedDay(date)
            }
          />
        </View>
      ) : null}
      <HubBoard key={date} date={date} />
      <OnboardingCard />
    </HubPage>
  );
}
