import { DAY_GAMES } from "@miolos/play/play/day-games";
import { View } from "react-native";

import { copy } from "../copy";
import { FailureCard } from "../day/failure-card";
import { retryKnownDay, useKnownDay, type KnownDay } from "../day/known-day";
import { Notice } from "../day/notice";
import { useAccountEpoch } from "../platform/session";
import { useAnnouncement } from "../play/use-announcement";
import { DayProgress, MetaText } from "./day-progress";
import { FromSite } from "./from-site";
import { CardGrid, HubBoard } from "./hub-board";
import { HubPage } from "./hub-page";
import { OnboardingCard } from "./onboarding-card";

export function Hoje() {
  const known = useKnownDay();
  const account = useAccountEpoch();
  const date = known.state === "none" ? undefined : known.day?.date;

  return (
    <HubPage date={date} meta={<Meta known={known} />}>
      <FromSite />
      {known.state === "none" ? (
        <View style={{ marginTop: 26 }}>
          <FailureCard because={known.because} onRetry={retryKnownDay} />
        </View>
      ) : date === undefined ? (
        <WaitingCards />
      ) : (
        <DayCards key={account} known={known} date={date} />
      )}
    </HubPage>
  );
}

function Meta({ known }: { readonly known: KnownDay }) {
  if (known.state === "none") {
    return null;
  }
  return known.day === undefined ? (
    <MetaText>{copy.daily.loadingDay}</MetaText>
  ) : (
    <DayProgress date={known.day.date} />
  );
}

function WaitingCards() {
  useAnnouncement(copy.daily.loadingDay);

  return <CardGrid games={DAY_GAMES} />;
}

function DayCards({
  known,
  date,
}: {
  readonly known: KnownDay;
  readonly date: string;
}) {
  return (
    <>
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
    </>
  );
}
