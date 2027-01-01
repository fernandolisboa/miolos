"use client";

import { useAttachForm } from "@miolos/play/attach/use-attach-form";
import { messages, routes } from "@miolos/play/i18n";
import Link from "next/link";

import { requestAttachLink } from "./attach-client";
import styles from "./attach-form.module.css";

export function ConsentCheckbox({
  id,
  label,
  checked,
  disabled = false,
  onChange,
}: {
  id: string;
  label: string;
  checked: boolean;
  disabled?: boolean;
  onChange: (checked: boolean) => void;
}) {
  return (
    <label className={styles.consent} htmlFor={id}>
      <input
        id={id}
        className={styles.checkbox}
        type="checkbox"
        checked={checked}
        disabled={disabled}
        onChange={(event) => {
          onChange(event.target.checked);
        }}
      />
      <span>{label}</span>
    </label>
  );
}

export function AttachForm({ onDismiss }: { onDismiss?: () => void }) {
  const {
    phase,
    sentTo,
    email,
    setEmail,
    recovery,
    setRecovery,
    reminder,
    setReminder,
    error,
    submit,
  } = useAttachForm(requestAttachLink);

  if (phase === "sent") {
    return (
      <div className={styles.sent} data-attach-state={phase}>
        <p className={styles.sentLine}>{messages.attach.sent(sentTo)}</p>
        <p className={styles.sentNote}>{messages.attach.sentNote}</p>
      </div>
    );
  }

  return (
    <div data-attach-state={phase}>
      <p className={styles.lead}>{messages.attach.lead}</p>
      <form
        className={styles.form}
        onSubmit={(event) => {
          event.preventDefault();
          void submit();
        }}
      >
        <label className={styles.emailLabel} htmlFor="attach-email">
          {messages.attach.emailLabel}
        </label>
        <input
          id="attach-email"
          className={styles.emailInput}
          type="email"
          autoComplete="email"
          size={1}
          value={email}
          onChange={(event) => {
            setEmail(event.target.value);
          }}
        />

        <ConsentCheckbox
          id="attach-recovery"
          label={messages.attach.recoveryLabel}
          checked={recovery}
          onChange={setRecovery}
        />
        <ConsentCheckbox
          id="attach-reminder"
          label={messages.attach.reminderLabel}
          checked={reminder}
          onChange={setReminder}
        />

        <p className={styles.privacyLine}>
          {messages.attach.privacyLinkLead}{" "}
          <Link className={styles.privacyLink} href={routes.privacy}>
            {messages.attach.privacyLinkLabel}
          </Link>
          {" · "}
          <Link className={styles.privacyLink} href={routes.terms}>
            {messages.attach.termsLinkLabel}
          </Link>
        </p>

        {error !== null && (
          <p className={styles.error} role="status">
            <span aria-hidden className={styles.errorChip} />
            {messages.attach.errors[error]}
          </p>
        )}

        <div className={styles.actions}>
          <button
            type="submit"
            className={styles.submit}
            disabled={!recovery || phase === "sending"}
          >
            {phase === "sending"
              ? messages.attach.sending
              : messages.attach.submit}
          </button>
          {onDismiss && (
            <button
              type="button"
              className={styles.dismiss}
              onClick={onDismiss}
            >
              {messages.attach.dismiss}
            </button>
          )}
        </div>
      </form>
    </div>
  );
}
