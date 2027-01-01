import { installPlatform, platform } from "@miolos/play/platform";
import {
  resyncSettings,
  startSettingsSync,
} from "@miolos/play/settings/account-sync";
import { readSettings } from "@miolos/play/settings/settings";
import { readSyncState } from "@miolos/play/settings/sync-state";

import { startPhoneAccount } from "../account/phone-account";
import { startKnownDay } from "../day/known-day";
import { applyDeviceChoices } from "../settings/device-choices";
import { startStreak } from "../streak/streak";
import { nativePlatform } from "./native-platform";

let openMs = 0;

export function startPlatform(): void {
  installPlatform(nativePlatform);
  // The first read opens SQLite, which would otherwise happen inside a render.
  const at = performance.now();
  readSettings();
  applyDeviceChoices();
  openMs = performance.now() - at;
  startPhoneAccount();
  startKnownDay();
  startStreak();
  startAccountSync();
}

function startAccountSync(): void {
  if (readSyncState().on) {
    void startSettingsSync();
  }
  // see ADR-0195
  const resync = () => {
    if (readSyncState().on) {
      void resyncSettings();
    }
  };
  platform().lifecycle.listen("show", resync);
  platform().lifecycle.listen("online", resync);
}

export const storageOpenMs = (): number => openMs;
