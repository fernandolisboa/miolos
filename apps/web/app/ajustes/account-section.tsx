"use client";

import { useAccountEmail } from "@miolos/play/account/use-account-email";
import { messages } from "@miolos/play/i18n";

import { AttachForm, ConsentCheckbox } from "../../src/attach/attach-form";
import { ConfirmAction } from "../../src/components/confirm-action";
import styles from "./page.module.css";

const copy = messages.settings.account;

function AccountBody() {
  const { account, detached, detach, reminder } = useAccountEmail();

  if (account === undefined) {
    return null;
  }
  if (account === null) {
    return <p className={styles.body}>{copy.unavailable}</p>;
  }
  if (account.email === null) {
    return (
      <>
        {detached && (
          <p className={styles.body} role="status">
            {copy.detach.done}
          </p>
        )}
        <p className={styles.body}>{copy.none}</p>
        <AttachForm />
      </>
    );
  }
  return (
    <>
      <p className={styles.body}>
        {copy.attached}{" "}
        <strong className={styles.email}>{account.email}</strong>
      </p>
      <ConsentCheckbox
        id="settings-email-reminder"
        label={messages.attach.reminderLabel}
        checked={account.reminderConsent}
        disabled={reminder.busy}
        onChange={(granted) => {
          void reminder.change(granted);
        }}
      />
      {reminder.failed && (
        <p className={styles.note} role="status">
          {copy.reminderError}
        </p>
      )}
      <p className={styles.note}>{copy.lostDevice}</p>
      <ConfirmAction labels={copy.detach} run={detach} />
    </>
  );
}

export function AccountSection() {
  return (
    <section className={styles.card} aria-labelledby="settings-account-heading">
      <h2 id="settings-account-heading" className={styles.heading}>
        {copy.heading}
      </h2>
      <AccountBody />
    </section>
  );
}
