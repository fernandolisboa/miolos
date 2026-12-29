import { messages } from "@miolos/play/i18n";
import type { Metadata } from "next";

import { PageTopBar } from "../../src/components/page-top-bar";
import { metadataCopy } from "../../src/metadata/copy";
import { wordmarkTitle } from "../../src/metadata/wordmark-title";
import styles from "./page.module.css";
import { StatsView } from "./stats-view";

export const metadata: Metadata = {
  title: wordmarkTitle(messages.stats.title),
  description: metadataCopy.statsDescription,
};

export default function StatsPage() {
  return (
    <main className={styles.page} data-page="estatisticas">
      <PageTopBar />

      <div className={styles.titleBlock}>
        <h1 className={styles.title}>{messages.stats.title}</h1>
      </div>

      <StatsView />
    </main>
  );
}
