import {
  deleteAccount,
  type AccountDeletion,
} from "@miolos/play/account/delete-account";
import { refreshDayTruth } from "@miolos/play/day/day-truth";
import {
  completionsPending,
  flushPendingCompletions,
  resetCompletionSync,
} from "@miolos/play/play/sync";
import { safely } from "@miolos/play/safely";
import { turnSyncOff } from "@miolos/play/settings/account-sync";

import { forgetKnownDay } from "../day/known-day";
import {
  accountCount,
  endingSession,
  forgetSession,
  onSessionDead,
  sessionWasLost,
} from "../platform/session";
import { openStorage } from "../platform/storage";
import { readPhoneAccount } from "./phone-account";
import { signOut, type SignOut } from "./sign-out-client";

export async function deleteAccountHere(): Promise<AccountDeletion> {
  const end = await endingSession(async () => {
    const outcome = await deleteAccount();
    if (outcome === "failed") {
      return outcome;
    }
    const lost = sessionWasLost() || readPhoneAccount() === "ended";
    await forgetAccount();
    return lost ? "gone" : outcome;
  });
  return end ?? "failed";
}

// Outside the ending, so a game refused by a dead session still finds an account.
export async function signOutHere(): Promise<SignOut> {
  const account = accountCount();
  await flushPendingCompletions();
  if (completionsPending() || accountCount() !== account) {
    return "failed";
  }
  const end = await endingSession(async () => {
    const outcome = await signOut();
    if (outcome === "out") {
      await forgetAccount();
    }
    return outcome;
  });
  return end ?? "failed";
}

export function startSignOut(): void {
  onSessionDead(() => {
    if (readPhoneAccount() !== "leaving" || completionsPending()) {
      return false;
    }
    void forgetAccount();
    return true;
  });
}

async function forgetAccount(): Promise<void> {
  // No await before forgetSession: a request sent between would carry this account's games to the next.
  turnSyncOff();
  resetCompletionSync();
  wipeAccountData();
  forgetKnownDay();
  await forgetSession();
  refreshDayTruth();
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
