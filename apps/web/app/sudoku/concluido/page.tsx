import type { Metadata } from "next";
import { messages } from "@miolos/play/i18n";

import { ConclusionView } from "../../../src/play/conclusion-view";
import { conclusionMetadata, dailyPage } from "../../../src/play/daily-route";

export const dynamic = "force-dynamic";

export const metadata: Metadata = conclusionMetadata("sudoku");

export default async function SudokuConclusionPage() {
  return dailyPage("sudoku", (daily) => (
    <ConclusionView
      game="sudoku"
      date={daily.date}
      copy={messages.games.sudoku.conclusion}
    />
  ));
}
