import type { Metadata } from "next";
import { metadataCopy } from "../../../src/metadata/copy";
import { dailyPage } from "../../../src/play/daily-route";
import { TermoConclusion } from "../../../src/termo/termo-conclusion";

export const dynamic = "force-dynamic";

export const metadata: Metadata = metadataCopy.result("termo");

export default async function TermoConclusionPage() {
  return dailyPage("termo", (daily) => <TermoConclusion date={daily.date} />);
}
