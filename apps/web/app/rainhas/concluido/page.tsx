import { messages } from "@miolos/play/i18n";
import type { Metadata } from "next";

import { ConclusionView } from "../../../src/play/conclusion-view";
import { metadataCopy } from "../../../src/metadata/copy";
import { dailyPage } from "../../../src/play/daily-route";

export const dynamic = "force-dynamic";

export const metadata: Metadata = metadataCopy.result("queens");

export default async function QueensConclusionPage() {
  return dailyPage("queens", (daily) => (
    <ConclusionView
      game="queens"
      date={daily.date}
      copy={messages.games.queens.conclusion}
    />
  ));
}
