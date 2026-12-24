"use client";

import { ensureSession } from "@miolos/play/session/bootstrap";
import { readSyncState } from "@miolos/play/settings/sync-state";
import { useEffect } from "react";

export function SessionBootstrap() {
  useEffect(() => {
    void ensureSession().catch(() => undefined);
    if (readSyncState().on) {
      void import("@miolos/play/settings/account-sync")
        .then((sync) => sync.startSettingsSync())
        .catch(() => undefined);
    }
  }, []);
  return null;
}
