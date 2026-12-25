import { GAMES, recordFor, type DayResponse } from "@miolos/core";

export const YESTERDAY = "2026-12-24";
export const TODAY = "2026-12-25";
export const NOON_TODAY = new Date("2026-12-25T15:00:00Z");

export const aDay = (
  date: string,
  games: Partial<DayResponse["games"]> = {},
): DayResponse => ({
  date,
  games: {
    ...recordFor(GAMES, () => ({ status: "pending" as const })),
    ...games,
  },
});
