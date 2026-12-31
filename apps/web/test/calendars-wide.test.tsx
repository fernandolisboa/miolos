import type { StatsCalendarResponse } from "@miolos/core";
import {
  formatLongDate,
  formatMonth,
  messages,
  todaySaoPauloDate,
} from "@miolos/play/i18n";
import { render, waitFor, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { ArchiveIndexView } from "../app/arquivo/index-view";
import { ArchiveMonthView } from "../app/arquivo/month-view";
import StatsPage from "../app/estatisticas/page";
import { adjacentPeriods } from "@miolos/play/archive/calendar";
import { bodyOf, decl, stylesheet } from "./css-source";

const clients = vi.hoisted(() => ({
  fetchStats: vi.fn(),
  fetchStatsCalendar: vi.fn(),
  fetchFullDays: vi.fn(),
}));
vi.mock("@miolos/play/stats/stats-client", () => clients);

const medalsClient = vi.hoisted(() => ({ fetchMedals: vi.fn() }));
vi.mock("@miolos/play/medals/medals-client", () => medalsClient);

const CALENDAR: StatsCalendarResponse = {
  days: [
    { date: "2026-08-21", state: "onTime", perfect: false },
    { date: "2026-08-22", state: "missed", perfect: false },
    { date: "2026-09-01", state: "late", perfect: false },
  ],
};

beforeEach(() => {
  const none = {
    solved: 0,
    bestMs: null,
    averageMs: null,
    averageSampleCount: 0,
    histogram: [0, 0, 0, 0, 0, 0],
  };
  clients.fetchStats.mockResolvedValue({
    date: "2026-09-01",
    binairo: none,
    sudoku: none,
    nonogram: none,
    crossword: none,
    queens: none,
    minesweeper: none,
    termo: { solved: 0, distribution: [0, 0, 0, 0, 0, 0, 0] },
    perfectDays: 0,
    todayTermoGuesses: null,
  });
  clients.fetchFullDays.mockResolvedValue({ dates: [] });
  medalsClient.fetchMedals.mockReturnValue(new Promise(() => undefined));
});

afterEach(() => {
  vi.clearAllMocks();
});

async function renderMonths(
  calendar: StatsCalendarResponse | undefined,
): Promise<HTMLElement[]> {
  clients.fetchStatsCalendar.mockResolvedValue(calendar);
  const { container } = render(<StatsPage />);
  await waitFor(() => {
    expect(container.querySelector('[data-stats-state="skeleton"]')).toBeNull();
  });
  return [...container.querySelectorAll<HTMLElement>("[class*='_month_']")];
}

describe("the stats calendar draws whole months (T-WEB-S790)", () => {
  it("every day of a month shows its numeral; untracked days are bare and silent", async () => {
    const months = await renderMonths(CALENDAR);
    expect(months).toHaveLength(2);
    const [september, august] = months as [HTMLElement, HTMLElement];

    const days = august.querySelectorAll("[class*='_day_']");
    expect([...days].map((day) => day.textContent)).toEqual(
      Array.from({ length: 31 }, (_, index) => String(index + 1)),
    );
    expect(august.querySelectorAll("[data-state]")).toHaveLength(2);
    for (const day of days) {
      if (!day.hasAttribute("data-state")) {
        expect(day).toHaveAttribute("aria-hidden");
        expect(day).not.toHaveAttribute("role");
      }
    }
    expect(
      within(august).getByLabelText(
        messages.stats.calendar.dayAria.missed(formatLongDate("2026-08-22")),
      ),
    ).toHaveAttribute("data-state", "missed");

    expect(september.querySelectorAll("[class*='_day_']")).toHaveLength(30);
    expect(september.querySelectorAll("[data-state]")).toHaveLength(1);
  });

  it("each month carries the seven weekday initials, hidden from the reader", async () => {
    const months = await renderMonths(CALENDAR);
    for (const month of months) {
      const header = month.querySelector("[class*='weekdays']");
      expect(header).toHaveAttribute("aria-hidden");
      expect(
        [...(header as HTMLElement).children].map((cell) => cell.textContent),
      ).toEqual([...messages.stats.calendar.weekdays]);
    }
  });

  it("today, still playable, is marked so its missed state draws no ring", async () => {
    const today = todaySaoPauloDate(new Date());
    const months = await renderMonths({
      days: [{ date: today, state: "missed", perfect: false }],
    });
    const cell = months[0]?.querySelector("[data-today]");
    expect(cell).toHaveAttribute("data-state", "missed");
    expect(months[0]?.querySelectorAll("[data-today]")).toHaveLength(1);

    const sheet = stylesheet("app/estatisticas/stats-calendar.module.css");
    expect(
      decl(
        bodyOf(sheet, '.day[data-state="missed"][data-today]'),
        "box-shadow",
      ),
    ).toBe("none");
  });
});

describe("the stats months sit side by side (T-WEB-S791)", () => {
  const sheet = stylesheet("app/estatisticas/stats-calendar.module.css");

  it("the months fill an auto-fill grid and each month fills its track", () => {
    const months = bodyOf(sheet, ".months");
    expect(decl(months, "display")).toBe("grid");
    expect(decl(months, "grid-template-columns")).toMatch(
      /^repeat\(auto-fill, minmax\(min\(100%, [\d.]+rem\), 1fr\)\)$/,
    );
    expect(decl(bodyOf(sheet, ".month"), "width")).toBeUndefined();
  });

  it("the weekday header rides the day grid's own template and gap", () => {
    const header = bodyOf(sheet, ".weekdays");
    const grid = bodyOf(sheet, ".monthGrid");
    expect(decl(header, "grid-template-columns")).toBe("repeat(7, 1fr)");
    expect(decl(header, "grid-template-columns")).toBe(
      decl(grid, "grid-template-columns"),
    );
    expect(decl(header, "gap")).toBe(decl(grid, "gap"));
  });

  it("a missed day wears its legend swatch's ring, so it differs from an untracked one", () => {
    expect(
      decl(
        bodyOf(
          sheet,
          '.day[data-state="missed"],\n.legendSwatch[data-state="missed"]',
        ),
        "box-shadow",
      ),
    ).toBe("inset 0 0 0 1px var(--line)");
    expect(decl(bodyOf(sheet, ".day"), "box-shadow")).toBeUndefined();
  });
});

describe("the archive steps between months on the calendar itself (T-WEB-S792)", () => {
  const MONTHS = ["2026-10", "2026-09", "2026-08"];

  it("a middle month: previous, its name, next — in that order, in the card", () => {
    const { container } = render(
      <ArchiveMonthView
        month="2026-09"
        dates={new Set(["2026-09-01"])}
        months={MONTHS}
      />,
    );

    const head = container.querySelector("[class*='calendarHead']");
    expect(head?.closest("[class*='calendarCard']")).not.toBeNull();
    const parts = [...(head as HTMLElement).children];
    expect(parts.map((part) => part.tagName)).toEqual(["A", "H2", "A"]);
    expect(parts[0]).toHaveAttribute("href", "/arquivo/mes/2026-08");
    expect(parts[0]).toHaveAccessibleName(
      messages.archive.month.previousAria(formatMonth("2026-08-01")),
    );
    expect(parts[1]).toHaveTextContent(formatMonth("2026-09-01"));
    expect(parts[2]).toHaveAttribute("href", "/arquivo/mes/2026-10");
    expect(parts[2]).toHaveAccessibleName(
      messages.archive.month.nextAria(formatMonth("2026-10-01")),
    );
  });

  it("the index shows the newest month with the same card, and only a way back", () => {
    const { container } = render(
      <ArchiveIndexView
        calendar={{ month: "2026-10", dates: new Set(["2026-10-01"]) }}
        months={MONTHS}
      />,
    );

    const head = container.querySelector("[class*='calendarHead']");
    const parts = [...(head as HTMLElement).children];
    expect(parts[0]).toHaveAttribute("href", "/arquivo/mes/2026-09");
    expect(parts[2]?.tagName).toBe("SPAN");
    expect(parts[2]).toHaveAttribute("aria-hidden");
  });

  it("the month grid marks the month on screen", () => {
    const { container } = render(
      <ArchiveMonthView
        month="2026-09"
        dates={new Set(["2026-09-01"])}
        months={MONTHS}
      />,
    );

    const grid = container.querySelector("[class*='periodGrid']");
    const marked = [
      ...(grid as HTMLElement).querySelectorAll('[aria-current="true"]'),
    ];
    expect(marked).toHaveLength(1);
    expect(marked[0]).toHaveAttribute("href", "/arquivo/mes/2026-09");
  });
});

describe("the current month cell keeps its label on hover (T-WEB-S792)", () => {
  it("its paper label outranks `.page a:hover`", () => {
    const sheet = stylesheet("app/arquivo/arquivo.module.css");
    const cell = bodyOf(
      sheet,
      '.page .periodCellLink[aria-current="true"],\n.page .periodCellLink[aria-current="true"]:hover',
    );
    expect(decl(cell, "color")).toBe("var(--paper-card)");
    expect(decl(cell, "background")).toBe("var(--ink)");
  });
});

describe("adjacentPeriods (T-WEB-S793)", () => {
  const MONTHS = ["2026-10", "2026-09", "2026-08"];

  it("steps one month each way, and stops at both ends", () => {
    expect(adjacentPeriods(MONTHS, "2026-09")).toEqual({
      previous: "2026-08",
      next: "2026-10",
    });
    expect(adjacentPeriods(MONTHS, "2026-10")).toEqual({
      previous: "2026-09",
      next: undefined,
    });
    expect(adjacentPeriods(MONTHS, "2026-08")).toEqual({
      previous: undefined,
      next: "2026-09",
    });
    expect(adjacentPeriods(MONTHS, "2026-05")).toEqual({
      previous: undefined,
      next: undefined,
    });
  });
});
