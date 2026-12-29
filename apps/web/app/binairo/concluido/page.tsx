import type { Metadata } from "next";
import { messages } from "@miolos/play/i18n";

import { ConclusionView } from "../../../src/play/conclusion-view";
import { conclusionMetadata, dailyPage } from "../../../src/play/daily-route";

export const dynamic = "force-dynamic";

export const metadata: Metadata = conclusionMetadata("binairo");

export default async function BinairoConclusionPage() {
  return dailyPage("binairo", (daily) => (
    <ConclusionView
      game="binairo"
      date={daily.date}
      copy={messages.games.binairo.conclusion}
    />
  ));
}
