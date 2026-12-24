import { messages, routes } from "@miolos/play/i18n";
import type { Metadata } from "next";

import { PageTopBar } from "../../src/components/page-top-bar";
import { DeleteAccount } from "./delete-account";
import styles from "./page.module.css";

export const metadata: Metadata = { alternates: { canonical: routes.privacy } };

export default function PrivacyPage() {
  return (
    <main className={styles.page} data-page="privacidade">
      <PageTopBar />

      <div className={styles.titleBlock}>
        <h1 className={styles.title}>{messages.privacy.title}</h1>
        <p className={styles.lead}>{messages.privacy.intro}</p>
      </div>

      <section className={styles.section}>
        <h2 className={styles.heading}>
          {messages.privacy.controller.heading}
        </h2>
        <p className={styles.body}>{messages.privacy.controller.body}</p>
        <p className={styles.body}>
          {messages.privacy.controller.channelLead}{" "}
          <a
            className={styles.contact}
            href={`mailto:${messages.privacy.deletion.contactEmail}`}
          >
            {messages.privacy.deletion.contactEmail}
          </a>
          .
        </p>
        <p className={styles.body}>{messages.privacy.controller.vendors}</p>
      </section>

      <section className={styles.section}>
        <h2 className={styles.heading}>{messages.privacy.collected.heading}</h2>
        <ul className={styles.list}>
          <li>{messages.privacy.collected.account}</li>
          <li>{messages.privacy.collected.email}</li>
          <li>{messages.privacy.collected.google}</li>
          <li>{messages.privacy.collected.telemetry}</li>
          <li>{messages.privacy.collected.medals}</li>
          <li>{messages.privacy.collected.gameSettings}</li>
          <li>{messages.privacy.collected.push}</li>
        </ul>
      </section>

      <section className={styles.section}>
        <h2 className={styles.heading}>{messages.privacy.why.heading}</h2>
        <ul className={styles.list}>
          <li>{messages.privacy.why.recovery}</li>
          <li>{messages.privacy.why.google}</li>
          <li>{messages.privacy.why.reminder}</li>
        </ul>
      </section>

      <section className={styles.section}>
        <h2 className={styles.heading}>{messages.privacy.consents.heading}</h2>
        <p className={styles.body}>{messages.privacy.consents.body}</p>
      </section>

      <section className={styles.section}>
        <h2 className={styles.heading}>{messages.privacy.deletion.heading}</h2>
        <p className={styles.body}>{messages.privacy.deletion.selfService}</p>
        <p className={styles.body}>
          {messages.privacy.deletion.contactLead}{" "}
          <a
            className={styles.contact}
            href={`mailto:${messages.privacy.deletion.contactEmail}`}
          >
            {messages.privacy.deletion.contactEmail}
          </a>
          .
        </p>
      </section>

      <section className={styles.section}>
        <h2 className={styles.heading}>
          {messages.privacy.noPassword.heading}
        </h2>
        <p className={styles.body}>{messages.privacy.noPassword.body}</p>
        <p className={styles.revision}>{messages.privacy.revision}</p>
      </section>

      <DeleteAccount />
    </main>
  );
}
