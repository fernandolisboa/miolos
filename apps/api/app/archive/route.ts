import { archiveResponseSchema } from "@miolos/core";
import { listArchivedDates } from "@miolos/db";

import { archiveRead } from "../../src/archive-route";

export const dynamic = "force-dynamic";

export function GET(): Promise<Response> {
  return archiveRead(archiveResponseSchema, async (db) => ({
    dates: await listArchivedDates(db),
  }));
}
