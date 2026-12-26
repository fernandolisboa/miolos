"use client";

import { useTelemetrySending } from "@miolos/play/account/use-telemetry-sending";
import { messages, routes } from "@miolos/play/i18n";
import Link from "next/link";

import { Switch } from "../../src/components/switch";
import switchStyles from "../../src/components/switch.module.css";
import styles from "./page.module.css";

const copy = messages.settings.telemetry;

function TelemetrySwitch() {
  const { sending, busy, failed, toggle } = useTelemetrySending();

  if (sending === undefined) {
    return null;
  }
  if (sending === null) {
    return <p className={styles.note}>{copy.unavailable}</p>;
  }

  return (
    <>
      <div className={switchStyles.switchRow}>
        <span id="settings-telemetry-toggle">{copy.toggle}</span>
        <Switch
          labelledBy="settings-telemetry-toggle"
          checked={sending}
          disabled={busy}
          onToggle={(next) => {
            void toggle(next);
          }}
        >
          {busy ? copy.busy : sending ? copy.on : copy.off}
        </Switch>
      </div>
      {failed && (
        <p className={styles.note} role="status">
          {copy.error}
        </p>
      )}
    </>
  );
}

export function TelemetrySection() {
  return (
    <section
      className={styles.card}
      aria-labelledby="settings-telemetry-heading"
    >
      <h2 id="settings-telemetry-heading" className={styles.heading}>
        {copy.heading}
      </h2>
      <p className={styles.body}>{copy.lead}</p>
      <TelemetrySwitch />
      <Link className={styles.textLink} href={routes.privacy}>
        {copy.privacyLink}
      </Link>
    </section>
  );
}
