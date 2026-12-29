import type { Metadata } from "next";
import { NonogramConclusion } from "../../../src/nonogram/nonogram-conclusion";
import { metadataCopy } from "../../../src/metadata/copy";
import { dailyPage } from "../../../src/play/daily-route";

export const dynamic = "force-dynamic";

export const metadata: Metadata = metadataCopy.result("nonogram");

export default async function NonogramConclusionPage() {
  return dailyPage("nonogram", (daily) => (
    <NonogramConclusion date={daily.date} />
  ));
}
