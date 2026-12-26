import {
  deleteAccount,
  type AccountDeletion,
} from "@miolos/play/account/delete-account";
import { refreshDayTruth } from "@miolos/play/day/day-truth";
import { resetCompletionSync } from "@miolos/play/play/sync";
import { safely } from "@miolos/play/safely";
import { turnSyncOff } from "@miolos/play/settings/account-sync";

import { forgetKnownDay } from "../day/known-day";
import { endingSession, forgetSession } from "../platform/session";
import { openStorage } from "../platform/storage";

export function deleteAccountHere(): Promise<AccountDeletion> {
  return endingSession(async () => {
    const outcome = await deleteAccount();
    if (outcome === "failed") {
      return outcome;
    }
    // No await before forgetSession: a request sent between would carry this account's games to the next.
    turnSyncOff();
    resetCompletionSync();
    wipeAccountData();
    forgetKnownDay();
    await forgetSession();
    refreshDayTruth();
    return outcome;
  });
}

function wipeAccountData(): void {
  const store = openStorage();
  const keys = safely(
    () => Array.from({ length: store.length }, (_, index) => store.key(index)),
    [],
  );
  for (const key of keys) {
    if (key?.startsWith("miolos:")) {
      safely(() => {
        store.removeItem(key);
      }, undefined);
    }
  }
}
