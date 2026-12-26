import { archiveDayResponseSchema, GAMES, recordFor } from "@miolos/core";
import { listArchivedDays } from "@miolos/db";

import { archiveDateRead } from "../../../src/archive-route";

export const dynamic = "force-dynamic";

export const GET = archiveDateRead(
  archiveDayResponseSchema,
  async (db, date) => {
    const days = await listArchivedDays(db, { from: date, to: date });
    const archived = new Set(days.map(({ game }) => game));
    return archived.size === 0
      ? undefined
      : { date, games: recordFor(GAMES, (game) => archived.has(game)) };
  },
);
