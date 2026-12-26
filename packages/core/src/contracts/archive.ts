import { z } from "zod";

import { calendarDateString } from "./daily";
import { GAMES, recordFor } from "../game";

export const archiveResponseSchema = z.object({
  dates: z.array(calendarDateString),
});

export type ArchiveResponse = z.infer<typeof archiveResponseSchema>;

export const archiveDayResponseSchema = z.object({
  date: calendarDateString,
  games: z.object(recordFor(GAMES, () => z.boolean())),
});

export type ArchiveDayResponse = z.infer<typeof archiveDayResponseSchema>;
