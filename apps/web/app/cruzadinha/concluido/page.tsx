import { messages } from "@miolos/play/i18n";
import type { Metadata } from "next";

import { ConclusionView } from "../../../src/play/conclusion-view";
import { metadataCopy } from "../../../src/metadata/copy";
import { dailyPage } from "../../../src/play/daily-route";

export const dynamic = "force-dynamic";

export const metadata: Metadata = metadataCopy.result("crossword");

export default async function CrosswordConclusionPage() {
  return dailyPage("crossword", (daily) => (
    <ConclusionView
      game="crossword"
      date={daily.date}
      copy={messages.games.crossword.conclusion}
    />
  ));
}
