import { z } from "zod";

import { dayGameStateSchema } from "../day";
import { GAMES, recordFor } from "../game";
import { isoDateString } from "./daily";

export const dayResponseSchema = z.object({
  date: isoDateString,
  games: z.object(recordFor(GAMES, () => dayGameStateSchema)),
});

export type DayResponse = z.infer<typeof dayResponseSchema>;
