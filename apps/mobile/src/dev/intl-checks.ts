import type { GoldenCheck } from "@miolos/games/golden";
import {
  formatDayAndMonth,
  formatDayNumber,
  formatLongDate,
  formatMonth,
  formatMonthShort,
  formatShortDate,
  formatWeekday,
  locale,
  SAO_PAULO_TIME_ZONE,
  todaySaoPauloDate,
} from "@miolos/play/i18n";

const DAY = "2026-03-09";

function formatted(
  name: string,
  format: (isoDate: string) => string,
  expected: string,
): GoldenCheck {
  return { name: `intl/${name}`, expected, run: () => format(DAY) };
}

function saoPaulo(
  name: string,
  instant: string,
  expected: string,
): GoldenCheck {
  return {
    name: `intl/sao-paulo/${name}`,
    expected,
    run: () => todaySaoPauloDate(new Date(instant)),
  };
}

// The conclusion's top row writes any month, so the phone's words are compared.
const shortMonths = "jan fev mar abr mai jun jul ago set out nov dez".split(
  " ",
);

export const intlChecks: readonly GoldenCheck[] = [
  ...shortMonths.map((month, index) => {
    const date = `2026-${String(index + 1).padStart(2, "0")}-09`;
    return {
      name: `intl/short-date/${month}`,
      expected: `9 ${month}`,
      run: () => formatShortDate(date),
    };
  }),
  formatted("long-date", formatLongDate, "9 de março de 2026"),
  formatted("weekday", formatWeekday, "segunda-feira"),
  formatted("month", formatMonth, "março de 2026"),
  formatted("month-short", formatMonthShort, "mar"),
  formatted("day-and-month", formatDayAndMonth, "9 de março"),
  formatted("short-date", formatShortDate, "9 mar"),
  formatted("day-number", formatDayNumber, "9"),
  saoPaulo("before-midnight", "2026-12-24T02:59:59Z", "2026-12-23"),
  saoPaulo("after-midnight", "2026-12-24T03:00:00Z", "2026-12-24"),
  saoPaulo("summer-time-2018", "2018-11-20T02:30:00Z", "2018-11-20"),
  {
    name: "intl/sao-paulo/weekday",
    expected: "quinta-feira",
    run: () =>
      new Intl.DateTimeFormat(locale, {
        weekday: "long",
        timeZone: SAO_PAULO_TIME_ZONE,
      }).format(new Date("2026-12-24T03:00:00Z")),
  },
];
