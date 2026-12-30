import { locale } from "./locale";

function utcNoon(isoDate: string): Date {
  return new Date(`${isoDate}T12:00:00Z`);
}

const longDateFormat = new Intl.DateTimeFormat(locale, {
  dateStyle: "long",
  timeZone: "UTC",
});

const weekdayFormat = new Intl.DateTimeFormat(locale, {
  weekday: "long",
  timeZone: "UTC",
});

const monthFormat = new Intl.DateTimeFormat(locale, {
  month: "long",
  year: "numeric",
  timeZone: "UTC",
});

const monthNameFormat = new Intl.DateTimeFormat(locale, {
  month: "short",
  timeZone: "UTC",
});

const dayAndMonthFormat = new Intl.DateTimeFormat(locale, {
  day: "numeric",
  month: "long",
  timeZone: "UTC",
});

const dayNumberFormat = new Intl.DateTimeFormat(locale, {
  day: "numeric",
  timeZone: "UTC",
});

function withoutDot(abbreviation: string): string {
  return abbreviation.replace(/\.$/, "");
}

export function formatLongDate(isoDate: string): string {
  return longDateFormat.format(utcNoon(isoDate));
}

// The year keeps the word before it, so a wrapped title never ends on "2026" alone.
export function formatTitleDate(isoDate: string): string {
  return formatLongDate(isoDate).replace(/ (?=\d{4}$)/, "\u00a0");
}

export function formatWeekday(isoDate: string): string {
  return weekdayFormat.format(utcNoon(isoDate));
}

export function formatMonth(isoDate: string): string {
  return monthFormat.format(utcNoon(isoDate));
}

export function formatMonthShort(isoDate: string): string {
  return withoutDot(monthNameFormat.format(utcNoon(isoDate)));
}

export function formatDayAndMonth(isoDate: string): string {
  return dayAndMonthFormat.format(utcNoon(isoDate));
}

export function formatDayNumber(isoDate: string): string {
  return dayNumberFormat.format(utcNoon(isoDate));
}

export function formatShortDate(isoDate: string): string {
  return `${formatDayNumber(isoDate)} ${formatMonthShort(isoDate)}`;
}

export function formatElapsed(totalMs: number): string {
  const totalSeconds = Math.max(0, Math.floor(totalMs / 1000));
  const seconds = totalSeconds % 60;
  const minutes = Math.floor(totalSeconds / 60) % 60;
  const hours = Math.floor(totalSeconds / 3600);
  const pad = (value: number) => String(value).padStart(2, "0");
  return hours > 0
    ? `${hours}:${pad(minutes)}:${pad(seconds)}`
    : `${pad(minutes)}:${pad(seconds)}`;
}

export function joinList(items: readonly string[]): string {
  const last = items.at(-1) ?? "";
  return items.length < 2 ? last : `${items.slice(0, -1).join(", ")} e ${last}`;
}
