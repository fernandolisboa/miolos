import type { Db } from "@miolos/db";

import { captureEvent, runAfterResponse } from "./capture";

export function reportOptIn(db: Db, userId: string): void {
  runAfterResponse(() =>
    captureEvent({
      db,
      distinctId: userId,
      event: "notification_opt_in",
      properties: {},
    }),
  );
}
