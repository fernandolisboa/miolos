"use client";

import { messages } from "@miolos/play/i18n";
import { useStreak } from "@miolos/play/streak/use-streak";

import styles from "./page.module.css";

export function HubStreak() {
  const days = useStreak()?.streak;
  return (
    <div
      className={styles.streakStamp}
      role={days === undefined ? undefined : "img"}
      aria-hidden={days === undefined}
      aria-label={
        days === undefined ? undefined : messages.hoje.streak.aria(days)
      }
    >
      <div className={`${styles.streakNumeral} tabular-nums`}>
        {days ?? "\u00A0"}
      </div>
      <div className={styles.streakLabel}>{messages.hoje.streak.label}</div>
    </div>
  );
}
