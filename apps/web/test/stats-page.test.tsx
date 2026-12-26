import {
  statsResponseSchema,
  TIMED_GAMES,
  type StatsCalendarResponse,
} from "@miolos/core";
import {
  formatElapsed,
  formatLongDate,
  formatMonth,
  messages,
} from "@miolos/play/i18n";
import { render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import StatsPage from "../app/estatisticas/page";
import { bodyOf, decl, stylesheet } from "./css-source";

const clients = vi.hoisted(() => ({
  fetchStats: vi.fn(),
  fetchStatsCalendar: vi.fn(),
  fetchFullDays: vi.fn(),
}));
vi.mock("@miolos/play/stats/stats-client", () => clients);

const medalsClient = vi.hoisted(() => ({
  fetchMedals: vi.fn(),
}));
vi.mock("@miolos/play/medals/medals-client", () => medalsClient);

const STATS = statsResponseSchema.parse({
  date: "2026-08-02",
  binairo: {
    solved: 0,
    bestMs: null,
    averageMs: null,
    averageSampleCount: 0,
    histogram: [0, 0, 0, 0, 0, 0],
  },
  sudoku: {
    solved: 7,
    bestMs: 238_000,
    averageMs: 391_000,
    averageSampleCount: 4,
    histogram: [1, 0, 5, 0, 0, 1],
  },
  nonogram: {
    solved: 1,
    bestMs: 512_000,
    averageMs: 512_000,
    averageSampleCount: 1,
    histogram: [0, 0, 0, 0, 1, 0],
  },
  crossword: {
    solved: 0,
    bestMs: null,
    averageMs: null,
    averageSampleCount: 0,
    histogram: [0, 0, 0, 0, 0, 0],
  },
  queens: {
    solved: 0,
    bestMs: null,
    averageMs: null,
    averageSampleCount: 0,
    histogram: [0, 0, 0, 0, 0, 0],
  },
  minesweeper: {
    solved: 0,
    bestMs: null,
    averageMs: null,
    averageSampleCount: 0,
    histogram: [0, 0, 0, 0, 0, 0],
  },
  termo: { solved: 12, distribution: [0, 1, 4, 5, 2, 0, 3] },
  perfectDays: 2,
  todayTermoGuesses: null,
});

const CALENDAR: StatsCalendarResponse = {
  days: [
    { date: "2026-07-29", state: "missed", perfect: false },
    { date: "2026-07-30", state: "late", perfect: false },
    { date: "2026-07-31", state: "onTime", perfect: true },
    { date: "2026-08-01", state: "onTime", perfect: false },
    { date: "2026-08-02", state: "missed", perfect: false },
  ],
};

beforeEach(() => {
  medalsClient.fetchMedals.mockReturnValue(new Promise(() => undefined));
  clients.fetchFullDays.mockReset();
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe("the stats screen's honest zero (T-WEB-S153)", () => {
  it("renders the marker, every section and blanked tabular slots before any fetch settles", () => {
    clients.fetchStats.mockReturnValue(new Promise(() => undefined));
    clients.fetchStatsCalendar.mockReturnValue(new Promise(() => undefined));

    const { container } = render(<StatsPage />);

    expect(
      container.querySelector('[data-page="estatisticas"]'),
    ).not.toBeNull();
    expect(screen.getByText(messages.stats.title)).toBeInTheDocument();

    expect(
      screen.getByText(messages.stats.perfectDays.label).closest("section"),
    ).toHaveAttribute("aria-hidden", "true");

    expect(screen.getAllByText(messages.stats.rows.best)).toHaveLength(
      TIMED_GAMES.length,
    );
    expect(screen.getAllByText(messages.stats.rows.average)).toHaveLength(
      TIMED_GAMES.length,
    );
    expect(
      screen.getByText(messages.stats.rows.solved.termo),
    ).toBeInTheDocument();
    expect(screen.getByText(messages.stats.termo.fail)).toBeInTheDocument();

    expect(container.textContent).toContain(" ");
    expect(container.querySelectorAll(".tabular-nums").length).toBeGreaterThan(
      0,
    );

    expect(
      container.querySelector('[data-stats-state="skeleton"]'),
    ).not.toBeNull();
  });
});

describe("the fetched aggregates render (T-WEB-S154)", () => {
  it("renders the F5 stat rows, histogram arias, Termo distribution and the Dias Perfeitos count", async () => {
    clients.fetchStats.mockResolvedValue(STATS);
    clients.fetchStatsCalendar.mockResolvedValue(CALENDAR);

    render(<StatsPage />);

    expect(await screen.findByText(formatElapsed(238_000))).toBeInTheDocument();
    expect(screen.getByText(formatElapsed(391_000))).toBeInTheDocument();
    expect(
      screen.getByText(messages.stats.rows.solved.sudoku),
    ).toBeInTheDocument();

    expect(screen.getAllByText(messages.stats.emptyValue)).toHaveLength(8);

    expect(
      screen.getByLabelText(
        messages.stats.histogram.aria("entre 6 e 8 minutos", 5),
      ),
    ).toBeInTheDocument();

    expect(
      screen.getByLabelText(messages.stats.termo.rowAria(4, 5)),
    ).toBeInTheDocument();
    expect(
      screen.getByLabelText(messages.stats.termo.failAria(3)),
    ).toBeInTheDocument();

    const summary = screen.getByLabelText(messages.stats.perfectDays.aria(2));
    expect(summary).toHaveTextContent("2");
  });
});

describe("each timed game's histogram is in its own minutes (T-WEB-S1006)", () => {
  it("Campo Minado and Sudoku label and name their own buckets, and Rainhas starts under one minute", async () => {
    clients.fetchStats.mockResolvedValue(STATS);
    clients.fetchStatsCalendar.mockResolvedValue(CALENDAR);

    render(<StatsPage />);
    await screen.findByText(formatElapsed(238_000));

    const bars = (game: "minesweeper" | "sudoku" | "queens") => [
      ...(screen
        .getByRole("heading", { name: messages.games[game].name })
        .closest("article")
        ?.querySelectorAll('[role="img"]') ?? []),
    ];

    expect(bars("minesweeper").map((bar) => bar.textContent)).toEqual([
      "<2",
      "2–3",
      "3–4",
      "4–6",
      "6–8",
      ">8",
    ]);
    expect(
      bars("minesweeper").map((bar) => bar.getAttribute("aria-label")),
    ).toEqual([
      "0 jogos — menos de 2 minutos",
      "0 jogos — entre 2 e 3 minutos",
      "0 jogos — entre 3 e 4 minutos",
      "0 jogos — entre 4 e 6 minutos",
      "0 jogos — entre 6 e 8 minutos",
      "0 jogos — mais de 8 minutos",
    ]);

    expect(bars("sudoku").map((bar) => bar.textContent)).toEqual([
      "<4",
      "4–6",
      "6–8",
      "8–12",
      "12–16",
      ">16",
    ]);
    expect(bars("sudoku").map((bar) => bar.getAttribute("aria-label"))).toEqual(
      [
        "1 jogo — menos de 4 minutos",
        "0 jogos — entre 4 e 6 minutos",
        "5 jogos — entre 6 e 8 minutos",
        "0 jogos — entre 8 e 12 minutos",
        "0 jogos — entre 12 e 16 minutos",
        "1 jogo — mais de 16 minutos",
      ],
    );

    const queens = bars("queens");
    expect(queens[0]?.textContent).toBe("<1");
    expect(queens[0]).toHaveAttribute(
      "aria-label",
      "0 jogos — menos de 1 minuto",
    );
    expect(queens[1]).toHaveAttribute(
      "aria-label",
      "0 jogos — entre 1 e 2 minutos",
    );
  });
});

describe("the calendar renders the three states honestly (T-WEB-S155)", () => {
  it("groups months newest-first with distinct state hooks, the perfect marker and per-state arias", async () => {
    clients.fetchStats.mockResolvedValue(STATS);
    clients.fetchStatsCalendar.mockResolvedValue(CALENDAR);

    const { container } = render(<StatsPage />);

    expect(
      await screen.findByLabelText(
        messages.stats.calendar.dayAria.late(formatLongDate("2026-07-30")),
      ),
    ).toBeInTheDocument();
    expect(
      screen.getByLabelText(
        messages.stats.calendar.dayAria.onTimeMarked(
          formatLongDate("2026-07-31"),
          messages.dayMark.perfect,
        ),
      ),
    ).toBeInTheDocument();
    expect(
      screen.getByLabelText(
        messages.stats.calendar.dayAria.missed(formatLongDate("2026-08-02")),
      ),
    ).toBeInTheDocument();

    expect(
      container.querySelectorAll('[data-state="onTime"]').length,
    ).toBeGreaterThan(0);
    expect(
      container.querySelectorAll('[data-state="late"]').length,
    ).toBeGreaterThan(0);

    expect(container.querySelectorAll('[data-state="missed"]')).toHaveLength(3);
    expect(
      container.querySelectorAll('[role="img"][data-mark="perfect"]'),
    ).toHaveLength(1);

    const titles = [...container.querySelectorAll("h3")].map(
      (heading) => heading.textContent,
    );
    expect(titles).toEqual([
      formatMonth("2026-08-01"),
      formatMonth("2026-07-01"),
    ]);

    expect(
      screen.getByText(messages.stats.calendar.legend.onTime),
    ).toBeInTheDocument();
    expect(
      screen.getByText(messages.stats.calendar.legend.late),
    ).toBeInTheDocument();
    expect(
      screen.getByText(messages.stats.calendar.legend.missed),
    ).toBeInTheDocument();
  });

  it("renders the neutral current month with no legend claims on settled-null", async () => {
    clients.fetchStats.mockResolvedValue(undefined);
    clients.fetchStatsCalendar.mockResolvedValue(undefined);

    const { container } = render(<StatsPage />);
    await waitFor(() => {
      expect(
        container.querySelector('[data-stats-state="skeleton"]'),
      ).toBeNull();
    });

    expect(container.querySelectorAll("h3")).toHaveLength(1);
    expect(container.querySelectorAll("[data-state]")).toHaveLength(0);
    expect(
      screen.queryByText(messages.stats.calendar.legend.onTime),
    ).not.toBeInTheDocument();

    const summary = screen.getByLabelText(messages.stats.perfectDays.aria(0));
    expect(summary).toHaveTextContent("0");
  });
});

describe("the Dias Cheios numeral (T-WEB-S850)", () => {
  it("is a blank skeleton while loading, the calendar waits for it, then it counts the dates, first of the two summaries", async () => {
    clients.fetchStats.mockResolvedValue(STATS);
    clients.fetchStatsCalendar.mockResolvedValue(CALENDAR);
    let resolveFull: (value: { dates: string[] }) => void = () => undefined;
    clients.fetchFullDays.mockReturnValue(
      new Promise((resolve) => {
        resolveFull = resolve;
      }),
    );

    render(<StatsPage />);
    await screen.findByLabelText(messages.stats.perfectDays.aria(2));
    expect(
      screen.getByText(messages.stats.fullDays.label).closest("section"),
    ).toHaveAttribute("aria-hidden", "true");
    expect(
      screen.queryByText(messages.stats.calendar.legend.onTime),
    ).not.toBeInTheDocument();

    resolveFull({ dates: ["2026-07-31", "2026-08-01", "2026-08-02"] });
    const full = await screen.findByLabelText(messages.stats.fullDays.aria(3));
    expect(full).toHaveTextContent("3");
    expect(
      screen.getByText(messages.stats.calendar.legend.onTime),
    ).toBeInTheDocument();

    const labels = [
      ...document.querySelectorAll('section[data-stats-state="value"]'),
    ]
      .slice(0, 2)
      .map((section) => section.getAttribute("aria-label"));
    expect(labels).toEqual([
      messages.stats.fullDays.aria(3),
      messages.stats.perfectDays.aria(2),
    ]);
  });

  it("is absent when the read fails, while Dias Perfeitos keeps its zero", async () => {
    clients.fetchStats.mockResolvedValue(undefined);
    clients.fetchStatsCalendar.mockResolvedValue(undefined);
    clients.fetchFullDays.mockResolvedValue(undefined);

    render(<StatsPage />);
    await screen.findByLabelText(messages.stats.perfectDays.aria(0));
    await waitFor(() => {
      expect(
        screen.queryByText(messages.stats.fullDays.label),
      ).not.toBeInTheDocument();
    });
  });
});

describe("the calendar rings a Dia Cheio apart from the Dia Perfeito diamond (T-WEB-S851)", () => {
  it("marks a full on-time day, never a missed one, keeps the perfect day perfect, names both in aria and in the legend", async () => {
    clients.fetchStats.mockResolvedValue(STATS);
    clients.fetchStatsCalendar.mockResolvedValue(CALENDAR);
    clients.fetchFullDays.mockResolvedValue({
      dates: ["2026-07-31", "2026-08-01", "2026-08-02"],
    });

    const { container } = render(<StatsPage />);

    expect(
      await screen.findByLabelText(
        messages.stats.calendar.dayAria.onTimeMarked(
          formatLongDate("2026-08-01"),
          messages.dayMark.full,
        ),
      ),
    ).toHaveAttribute("data-mark", "full");
    expect(
      screen.getByLabelText(
        messages.stats.calendar.dayAria.onTimeMarked(
          formatLongDate("2026-07-31"),
          messages.dayMark.perfect,
        ),
      ),
    ).toHaveAttribute("data-mark", "perfect");
    expect(container.querySelectorAll('[role="img"][data-mark]')).toHaveLength(
      2,
    );

    expect(screen.getByText(messages.dayMark.full)).toBeInTheDocument();
    expect(screen.getByText(messages.dayMark.perfect)).toBeInTheDocument();

    const css = stylesheet("app/estatisticas/stats-calendar.module.css");
    expect(decl(bodyOf(css, '.mark[data-mark="full"]'), "border-radius")).toBe(
      "50%",
    );
    expect(decl(bodyOf(css, '.mark[data-mark="perfect"]'), "transform")).toBe(
      "rotate(45deg)",
    );
  });

  it("shows no mark and no mark legend when there is neither", async () => {
    clients.fetchStats.mockResolvedValue(STATS);
    clients.fetchStatsCalendar.mockResolvedValue({
      days: CALENDAR.days.map((day) => ({ ...day, perfect: false })),
    });
    clients.fetchFullDays.mockResolvedValue({ dates: [] });

    const { container } = render(<StatsPage />);
    await screen.findByText(messages.stats.calendar.legend.onTime);
    expect(container.querySelectorAll("[data-mark]")).toHaveLength(0);
    expect(screen.queryByText(messages.dayMark.full)).not.toBeInTheDocument();
    expect(
      screen.queryByText(messages.dayMark.perfect),
    ).not.toBeInTheDocument();
  });
});
