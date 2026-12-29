import { routes } from "@miolos/play/i18n";
import { termsPage } from "@miolos/play/legal/terms";
import type { Metadata } from "next";

import { LegalSections } from "../../src/components/legal-sections";
import { PageTopBar } from "../../src/components/page-top-bar";
import { wordmarkTitle } from "../../src/metadata/wordmark-title";
import styles from "./page.module.css";

export const metadata: Metadata = {
  title: wordmarkTitle(termsPage.title),
  description: termsPage.intro,
  alternates: { canonical: routes.terms },
};

export default function TermsPage() {
  return (
    <main className={styles.page} data-page="termos">
      <PageTopBar />

      <div className={styles.titleBlock}>
        <h1 className={styles.title}>{termsPage.title}</h1>
        <p className={styles.lead}>{termsPage.intro}</p>
      </div>

      <LegalSections page={termsPage} styles={styles} />
    </main>
  );
}
