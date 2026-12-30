"use client";

import { useMountFetch } from "@miolos/play/api/use-mount-fetch";
import { messages } from "@miolos/play/i18n";
import { turnSyncOff, turnSyncOn } from "@miolos/play/settings/account-sync";
import { useSyncState } from "@miolos/play/settings/sync-state";

import { useAccountVersion } from "../../src/account/account-changes";
import { fetchAccountState } from "../../src/account/account-client";
import { fetchGoogleState } from "../../src/account/google-client";
import { SettingSwitch } from "../../src/settings/game-settings";
import styles from "./page.module.css";

async function readHasAccount(): Promise<boolean> {
  const [account, google] = await Promise.all([
    fetchAccountState(),
    fetchGoogleState(),
  ]);
  return Boolean(account?.email) || google === "linked";
}

export function SyncToggle() {
  return <SyncRow key={useAccountVersion()} />;
}

function SyncRow() {
  const { on } = useSyncState();
  const hasAccount = useMountFetch(readHasAccount);

  // A switch left on stays reachable, so it can always be turned off.
  if (!on && hasAccount !== true) {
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
