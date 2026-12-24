import { appStatusResponseSchema } from "@miolos/core";
import { apiGet } from "@miolos/play/api/client";
import { platform } from "@miolos/play/platform";
import { flushPendingCompletions } from "@miolos/play/play/sync";
import { useEffect, useSyncExternalStore } from "react";

const SYNC_WAIT_MS = 5_000;

// Kept outside React: a navigation while blocked remounts the root layout, and
// state held there would start again as "not blocked".
let required = false;
let sent = 0;
let answered = 0;
const listeners = new Set<() => void>();

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

async function ask(): Promise<void> {
  const request = ++sent;
  const status = await apiGet(
    "/app/status",
    appStatusResponseSchema,
    "the app cannot ask whether it is too old",
  );
  if (status === undefined || request < answered) {
    return;
  }
  answered = request;
  if (status.updateRequired) {
    await Promise.race([
      flushPendingCompletions(),
      new Promise((done) => setTimeout(done, SYNC_WAIT_MS)),
    ]).catch(() => {});
    if (request < answered) {
      return;
    }
  }
  required = status.updateRequired;
  for (const listener of listeners) {
    listener();
  }
}

export function useUpdateRequired(): boolean {
  useEffect(() => {
    const { lifecycle } = platform();
    const stop = lifecycle.listen("visibility", () => {
      if (lifecycle.isVisible()) {
        void ask();
      }
    });
    void ask();
    return stop;
  }, []);

  return useSyncExternalStore(subscribe, () => required);
}
