import type { AccountStateResponse } from "@miolos/core";
import { useState } from "react";

import { useMountFetch } from "../api/use-mount-fetch";
import { announceAccountChange } from "./account-changes";
import {
  detachAccountEmail,
  fetchAccountState,
  setReminderConsent,
} from "./account-client";

export function useAccountEmail() {
  const fetched = useMountFetch(fetchAccountState);
  const [current, setCurrent] = useState<AccountStateResponse>();
  const [detached, setDetached] = useState(false);
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);
  const account = current ?? fetched;

  async function refresh(): Promise<void> {
    const fresh = await fetchAccountState();
    if (fresh) {
      setCurrent(fresh);
    }
  }

  async function changeReminder(granted: boolean): Promise<void> {
    setBusy(true);
    const answer = await setReminderConsent(granted);
    setFailed(answer === undefined);
    if (answer === undefined) {
      await refresh();
    } else {
      setCurrent((prev) => {
        const base = prev ?? account;
        return base?.email ? { ...base, reminderConsent: answer } : prev;
      });
    }
    setBusy(false);
  }

  function dropEmail(): void {
    setDetached(true);
    setCurrent({ email: null, reminderConsent: false });
    announceAccountChange();
  }

  async function detach(): Promise<boolean> {
    const done = await detachAccountEmail();
    if (done) {
      dropEmail();
    } else {
      await refresh();
      announceAccountChange();
    }
    return done;
  }

  return {
    account,
    detached,
    detach,
    dropEmail,
    refresh,
    reminder: { busy, failed, change: changeReminder },
  };
}
