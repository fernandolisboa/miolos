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
import { act, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import StatsPage from "../app/estatisticas/page";
import { bodyOf, decl, stylesheet } from "./css-source";

const clients = vi.hoisted(() => ({
  fetchStats: vi.fn(),
  fetchStatsCalendar: vi.fn(),
  fetchFullDays: vi.fn(),
}));
vi.mock("@miolos/play/stats/stats-client", () => clients);

const session = vi.hoisted(() => ({
  ensureSession: vi.fn(() => Promise.resolve()),
  retryFailedMint: vi.fn(() => Promise.resolve()),
}));
vi.mock("@miolos/play/session/bootstrap", () => session);

const sync = vi.hoisted(() => ({
  flushPendingCompletions: vi.fn(() => Promise.resolve()),
}));
vi.mock("@miolos/play/play/sync", () => sync);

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

const EMPTY_GAME = {
  solved: 0,
  bestMs: null,
  averageMs: null,
  averageSampleCount: 0,
  histogram: [0, 0, 0, 0, 0, 0] as [
    number,
    number,
    number,
    number,
    number,
    number,
  ],
};

const NOTHING = statsResponseSchema.parse({
  ...STATS,
  sudoku: EMPTY_GAME,
  nonogram: EMPTY_GAME,
  termo: { solved: 0, distribution: [0, 0, 0, 0, 0, 0, 0] },
  perfectDays: 0,
});

beforeEach(() => {
  medalsClient.fetchMedals.mockReset();
  medalsClient.fetchMedals.mockResolvedValue({ medals: [] });
  clients.fetchFullDays.mockReset();
  clients.fetchFullDays.mockResolvedValue({ dates: [] });
  session.retryFailedMint.mockClear();
  sync.flushPendingCompletions.mockClear();
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe("the page waits for every answer, then draws once (T-WEB-S153)", () => {
  it.each([
    ["the counts and cards", () => clients.fetchStats],
    ["the calendar", () => clients.fetchStatsCalendar],
    ["the Dias Cheios", () => clients.fetchFullDays],
    ["the medals", () => medalsClient.fetchMedals],
  ])(
    "shows only the title and the waiting line while %s are on their way",
    async (_what, last) => {
      clients.fetchStats.mockResolvedValue(STATS);
      clients.fetchStatsCalendar.mockResolvedValue(CALENDAR);
      clients.fetchFullDays.mockResolvedValue({ dates: ["2026-07-31"] });
      medalsClient.fetchMedals.mockResolvedValue({ medals: ["first-win"] });
      const answer: unknown = await last()();
      let arrive: () => void = () => undefined;
      last().mockReturnValue(
        new Promise((resolve) => {
          arrive = () => {
            resolve(answer);
          };
        }),
      );

      const { container } = render(<StatsPage />);
      await act(async () => {
        await new Promise((resolve) => setTimeout(resolve, 0));
      });

      expect(
        screen.getAllByRole("heading").map((heading) => heading.textContent),
      ).toEqual([messages.stats.title, messages.stats.loading]);
      expect(container.querySelector("article")).toBeNull();

      arrive();
      expect(
        await screen.findByLabelText(messages.stats.perfectDays.aria(2)),
      ).toBeInTheDocument();
      expect(screen.queryByText(messages.stats.loading)).toBeNull();
      expect(container.querySelectorAll("article")).toHaveLength(
        TIMED_GAMES.length + 1,
      );
      expect(screen.getByText(messages.medals.title)).toBeInTheDocument();
      expect(
        screen.getByText(messages.stats.calendar.title),
      ).toBeInTheDocument();
    },
  );
});

describe("the waiting line (T-WEB-S2682)", () => {
  it("stays unseen for 200 ms and keeps the page longer than the screen", () => {
    const css = stylesheet("app/estatisticas/page.module.css");
    const waiting = bodyOf(css, '.notice[data-stats-state="waiting"]');
    expect(decl(waiting, "margin-bottom")).toBe("100dvh");
    expect(decl(waiting, "animation")).toBe("notice-wait 0s 200ms backwards");
    expect(
      decl(bodyOf(bodyOf(css, "@keyframes notice-wait"), "from"), "visibility"),
    ).toBe("hidden");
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
});

describe("the Dias Cheios numeral (T-WEB-S850)", () => {
  it("counts the dates, first of the two summaries", async () => {
    clients.fetchStats.mockResolvedValue(STATS);
    clients.fetchStatsCalendar.mockResolvedValue(CALENDAR);
    clients.fetchFullDays.mockResolvedValue({
      dates: ["2026-07-31", "2026-08-01", "2026-08-02"],
    });

    render(<StatsPage />);

    const full = await screen.findByLabelText(messages.stats.fullDays.aria(3));
    expect(full).toHaveTextContent("3");
    expect(full.nextElementSibling).toHaveAttribute(
      "aria-label",
      messages.stats.perfectDays.aria(2),
    );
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

describe("a read that fails shows no number (T-WEB-S2422)", () => {
  it.each(["fetchStats", "fetchStatsCalendar", "fetchFullDays"] as const)(
    "says so in place of everything when %s gives no answer, with the others still on their way",
    async (client) => {
      const pending = new Promise(() => undefined);
      clients.fetchStats.mockReturnValue(pending);
      clients.fetchStatsCalendar.mockReturnValue(pending);
      clients.fetchFullDays.mockReturnValue(pending);
      medalsClient.fetchMedals.mockReturnValue(pending);
      clients[client].mockResolvedValue(undefined);

      const { container } = render(<StatsPage />);

      expect(await screen.findByRole("alert")).toHaveTextContent(
        messages.stats.fault,
      );
      expect(container.querySelector("article")).toBeNull();
      expect(
        screen.queryByText(messages.stats.rows.best),
      ).not.toBeInTheDocument();
    },
  );

  it("retries the session, sends what is queued, then reads again on Tentar de novo", async () => {
    clients.fetchStats.mockResolvedValueOnce(undefined);
    clients.fetchStats.mockResolvedValue(STATS);
    clients.fetchStatsCalendar.mockResolvedValue(CALENDAR);

    render(<StatsPage />);
    fireEvent.click(
      await screen.findByRole("button", {
        name: messages.freePlay.error.retry,
      }),
    );

    expect(
      await screen.findByLabelText(messages.stats.perfectDays.aria(2)),
    ).toBeInTheDocument();
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
    expect(session.retryFailedMint).toHaveBeenCalledOnce();
    expect(sync.flushPendingCompletions).toHaveBeenCalledOnce();
    expect(
      sync.flushPendingCompletions.mock.invocationCallOrder[0],
    ).toBeLessThan(clients.fetchStats.mock.invocationCallOrder.at(-1) ?? 0);
  });
});

describe("a player with no result yet (T-WEB-S2423)", () => {
  it("gets one empty state in place of the counts and the cards, over the calendar", async () => {
    clients.fetchStats.mockResolvedValue(NOTHING);
    clients.fetchStatsCalendar.mockResolvedValue(CALENDAR);

    const { container } = render(<StatsPage />);
    const waiting = screen.getByRole("heading", {
      name: messages.stats.loading,
    });

    // One card changes its words: a new one would be a late largest paint.
    expect(
      await screen.findByRole("heading", { name: messages.stats.empty.title }),
    ).toBe(waiting);
    expect(screen.getByText(messages.stats.empty.body)).toBeInTheDocument();
    expect(container.querySelector("article")).toBeNull();
    expect(
      screen.queryByText(messages.stats.perfectDays.label()),
    ).not.toBeInTheDocument();
    expect(
      screen.getByRole("heading", { name: messages.stats.calendar.title }),
    ).toBeInTheDocument();
  });
});

describe("a count of one reads as one (T-WEB-S2424)", () => {
  it("labels both numerals in the singular", async () => {
    clients.fetchStats.mockResolvedValue({ ...STATS, perfectDays: 1 });
    clients.fetchStatsCalendar.mockResolvedValue(CALENDAR);
    clients.fetchFullDays.mockResolvedValue({ dates: ["2026-07-31"] });

    render(<StatsPage />);

    expect(
      await screen.findByLabelText(messages.stats.fullDays.aria(1)),
    ).toHaveTextContent("1Dia Cheio");
    expect(
      screen.getByLabelText(messages.stats.perfectDays.aria(1)),
    ).toHaveTextContent("1Dia Perfeito");
  });
});
