"use client";

import { messages } from "@miolos/play/i18n";
import { turnSyncOff, turnSyncOn } from "@miolos/play/settings/account-sync";
import { useSyncState } from "@miolos/play/settings/sync-state";

import { SettingSwitch } from "../../src/settings/game-settings";

export function SyncToggle() {
  const { on } = useSyncState();
  return (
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
  );
}
