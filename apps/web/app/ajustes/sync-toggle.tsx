"use client";

import { useAccountVersion } from "@miolos/play/account/account-changes";
import { useHasAccount } from "@miolos/play/account/use-has-account";
import { messages } from "@miolos/play/i18n";
import { turnSyncOff, turnSyncOn } from "@miolos/play/settings/account-sync";
import { useSyncState } from "@miolos/play/settings/sync-state";

import { SettingSwitch } from "../../src/settings/game-settings";
import styles from "./page.module.css";

export function SyncToggle() {
  return <SyncRow key={useAccountVersion()} />;
}

function SyncRow() {
  const { on } = useSyncState();
  const hasAccount = useHasAccount();

  // A switch left on stays reachable, so it can always be turned off.
  if (!on && !hasAccount) {
    return null;
  }

  return (
    <div className={styles.sync}>
      <SettingSwitch
        text={messages.settings.games.sync}
        checked={on}
        onChange={(next) => {
          if (next) {
            void turnSyncOn();
          } else {
            turnSyncOff();
          }
        }}
      />
    </div>
  );
}
