import { routes } from "@miolos/play/i18n";
import { privacyPage } from "@miolos/play/legal/privacy";
import type { Metadata } from "next";

import { LegalSections } from "../../src/components/legal-sections";
import { PageTopBar } from "../../src/components/page-top-bar";
import { wordmarkTitle } from "../../src/metadata/wordmark-title";
import { DeleteAccount } from "./delete-account";
import styles from "./page.module.css";

export const metadata: Metadata = {
  title: wordmarkTitle(privacyPage.title),
  description: privacyPage.intro,
  alternates: { canonical: routes.privacy },
};

export default function PrivacyPage() {
  return (
    <main className={styles.page} data-page="privacidade">
      <PageTopBar />

      <div className={styles.titleBlock}>
        <h1 className={styles.title}>{privacyPage.title}</h1>
        <p className={styles.lead}>{privacyPage.intro}</p>
      </div>

      <LegalSections page={privacyPage} styles={styles} />
      <DeleteAccount />
    </main>
  );
}
