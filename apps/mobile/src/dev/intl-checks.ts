import type { GoldenCheck } from "@miolos/games/golden";

const DAY = new Date("2026-03-09T12:00:00Z");

const ptBR = (options: Intl.DateTimeFormatOptions) =>
  new Intl.DateTimeFormat("pt-BR", options);

function formatted(
  name: string,
  options: Intl.DateTimeFormatOptions,
  expected: string,
): GoldenCheck {
  return {
    name: `intl/${name}`,
    expected,
    run: () => ptBR({ ...options, timeZone: "UTC" }).format(DAY),
  };
}

function parts(
  name: string,
  options: Intl.DateTimeFormatOptions,
  instant: string,
  expected: string,
): GoldenCheck {
  const at = new Date(instant);
  return {
    name: `intl/${name}`,
    expected,
    run: () =>
      ptBR(options)
        .formatToParts(at)
        .map((part) => `${part.type}=${part.value}`)
        .join("|"),
  };
}

const SAO_PAULO_DAY = {
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
  timeZone: "America/Sao_Paulo",
} as const;

export const intlChecks: readonly GoldenCheck[] = [
  formatted("long-date", { dateStyle: "long" }, "9 de março de 2026"),
  formatted("month", { month: "long", year: "numeric" }, "março de 2026"),
  formatted("month-short", { month: "short" }, "mar."),
  formatted("day-and-month", { day: "numeric", month: "long" }, "9 de março"),
  parts(
    "short-date",
    { day: "numeric", month: "short", timeZone: "UTC" },
    "2026-03-09T12:00:00Z",
    "day=9|literal= de |month=mar.",
  ),
  formatted("day-number", { day: "numeric" }, "9"),
  parts(
    "sao-paulo/before-midnight",
    SAO_PAULO_DAY,
    "2026-12-24T02:59:59Z",
    "day=23|literal=/|month=12|literal=/|year=2026",
  ),
  parts(
    "sao-paulo/after-midnight",
    SAO_PAULO_DAY,
    "2026-12-24T03:00:00Z",
    "day=24|literal=/|month=12|literal=/|year=2026",
  ),
  parts(
    "sao-paulo/summer-time-2018",
    SAO_PAULO_DAY,
    "2018-11-20T02:30:00Z",
    "day=20|literal=/|month=11|literal=/|year=2018",
  ),
  parts(
    "sao-paulo/full-date",
    { dateStyle: "full", timeZone: "America/Sao_Paulo" },
    "2026-12-24T03:00:00Z",
    "weekday=quinta-feira|literal=, |day=24|literal= de |month=dezembro|literal= de |year=2026",
  ),
];
