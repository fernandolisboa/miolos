"use client";

import { useAccountVersion } from "@miolos/play/account/account-changes";
import { useSyncRow } from "@miolos/play/account/use-sync-row";
import { messages } from "@miolos/play/i18n";

import { SettingSwitch } from "../../src/settings/game-settings";
import styles from "./page.module.css";

export function SyncToggle() {
  return <SyncRow key={useAccountVersion()} />;
}

function SyncRow() {
  const { shown, on, toggle } = useSyncRow();

  return shown ? (
    <div className={styles.sync}>
      <SettingSwitch
        text={messages.settings.games.sync}
        checked={on}
        onChange={toggle}
      />
    </div>
  ) : null;
}
