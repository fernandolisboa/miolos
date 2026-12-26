import {
  DAY_MARKS,
  type CalendarDay,
  type CalendarDayState,
  type DayMark,
} from "@miolos/core";

import { formatLongDate, messages } from "../i18n";

export const LEGEND_STATES = [
  "onTime",
  "late",
  "missed",
] as const satisfies readonly CalendarDayState[];

export function marksByDate(
  days: readonly CalendarDay[],
  fullDates: readonly string[],
): ReadonlyMap<string, DayMark> {
  const full = new Set(fullDates);
  const marks = new Map<string, DayMark>();
  for (const day of days) {
    if (day.perfect) {
      marks.set(day.date, "perfect");
    } else if (day.state === "onTime" && full.has(day.date)) {
      marks.set(day.date, "full");
    }
  }
  return marks;
}

export function shownMarks(
  marks: ReadonlyMap<string, DayMark>,
): readonly DayMark[] {
  const present = new Set(marks.values());
  return DAY_MARKS.filter((mark) => present.has(mark));
}

export function dayAria(day: CalendarDay, mark: DayMark | undefined): string {
  const date = formatLongDate(day.date);
  const aria = messages.stats.calendar.dayAria;
  if (day.state === "onTime") {
    return mark === undefined
      ? aria.onTime(date)
      : aria.onTimeMarked(date, messages.dayMark[mark]);
  }
  return day.state === "late" ? aria.late(date) : aria.missed(date);
}
