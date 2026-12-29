import type { Metadata } from "next";
import { MinesweeperConclusion } from "../../../src/minesweeper/minesweeper-conclusion";
import { metadataCopy } from "../../../src/metadata/copy";
import { dailyPage } from "../../../src/play/daily-route";

export const dynamic = "force-dynamic";

export const metadata: Metadata = metadataCopy.result("minesweeper");

export default async function MinesweeperConclusionPage() {
  return dailyPage("minesweeper", (daily) => (
    <MinesweeperConclusion daily={daily} />
  ));
}
