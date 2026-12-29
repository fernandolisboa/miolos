import type { Metadata } from "next";
import { MinesweeperConclusion } from "../../../src/minesweeper/minesweeper-conclusion";
import { conclusionMetadata, dailyPage } from "../../../src/play/daily-route";

export const dynamic = "force-dynamic";

export const metadata: Metadata = conclusionMetadata("minesweeper");

export default async function MinesweeperConclusionPage() {
  return dailyPage("minesweeper", (daily) => (
    <MinesweeperConclusion daily={daily} />
  ));
}
