import { GAMES } from "@miolos/core";
import type { ArchivedDay } from "@miolos/db";
import { monthOf } from "@miolos/play/archive/calendar";

export const NEWEST_MONTH_ROW_WINDOW = 31 * GAMES.length;

export interface ArchiveIndexCalendar {
  readonly month: string;

  readonly dates: ReadonlySet<string>;
}

export function archivedDates(
  days: readonly ArchivedDay[],
  month?: string,
): ReadonlySet<string> {
  const dates = new Set<string>();
  for (const day of days) {
    if (month === undefined || monthOf(day.date) === month) {
      dates.add(day.date);
    }
  }
  return dates;
}

export function newestMonthCalendar(
  days: readonly ArchivedDay[],
): ArchiveIndexCalendar | undefined {
  const first = days[0];
  if (first === undefined) {
    return undefined;
  }
  const month = monthOf(first.date);
  return { month, dates: archivedDates(days, month) };
}
