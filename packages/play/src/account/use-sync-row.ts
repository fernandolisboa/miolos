import { useMountFetch } from "../api/use-mount-fetch";
import { turnSyncOff, turnSyncOn } from "../settings/account-sync";
import { useSyncState } from "../settings/sync-state";
import { fetchAccountState, fetchGoogleState } from "./account-client";

async function readHasAccount(): Promise<boolean> {
  const [account, google] = await Promise.all([
    fetchAccountState(),
    fetchGoogleState(),
  ]);
  return Boolean(account?.email) || google === "linked";
}

export function useSyncRow() {
  const { on } = useSyncState();
  const hasAccount = useMountFetch(readHasAccount) === true;

  return {
    // A switch left on stays reachable, so it can always be turned off.
    shown: on || hasAccount,
    on,
    toggle: (next: boolean) => {
      if (next) {
        void turnSyncOn();
      } else {
        turnSyncOff();
      }
    },
  };
}
