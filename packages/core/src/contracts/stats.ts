import { z } from "zod";

import { recordFor } from "../game";
import { TIMED_GAMES } from "../stats";
import { calendarDateString, isoDateString } from "./daily";

const statCount = z.number().int().min(0);

export const timedGameStatsSchema = z.object({
  solved: statCount,
  bestMs: z.number().int().min(0).nullable(),
  averageMs: z.number().int().min(0).nullable(),
  averageSampleCount: statCount,
  histogram: z.tuple([
    statCount,
    statCount,
    statCount,
    statCount,
    statCount,
    statCount,
  ]),
});

export const termoStatsSchema = z.object({
  solved: statCount,
  distribution: z.tuple([
    statCount,
    statCount,
    statCount,
    statCount,
    statCount,
    statCount,
    statCount,
  ]),
});

export const statsResponseSchema = z.object({
  date: isoDateString,
  ...recordFor(TIMED_GAMES, () => timedGameStatsSchema),
  termo: termoStatsSchema,
  perfectDays: statCount,
  todayTermoGuesses: z.number().int().min(1).max(6).nullable(),
});
export type StatsResponse = z.infer<typeof statsResponseSchema>;

export const calendarDayStateSchema = z.enum(["onTime", "late", "missed"]);

export const statsCalendarResponseSchema = z.object({
  days: z
    .array(
      z.object({
        date: calendarDateString,
        state: calendarDayStateSchema,
        perfect: z.boolean(),
      }),
    )
    .min(1),
});
export type StatsCalendarResponse = z.infer<typeof statsCalendarResponseSchema>;

export const fullDaysResponseSchema = z.object({
  dates: z.array(calendarDateString),
});
export type FullDaysResponse = z.infer<typeof fullDaysResponseSchema>;
