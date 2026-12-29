import type { Metadata } from "next";
import { conclusionMetadata, dailyPage } from "../../../src/play/daily-route";
import { TermoConclusion } from "../../../src/termo/termo-conclusion";

export const dynamic = "force-dynamic";

export const metadata: Metadata = conclusionMetadata("termo");

export default async function TermoConclusionPage() {
  return dailyPage("termo", (daily) => <TermoConclusion date={daily.date} />);
}
