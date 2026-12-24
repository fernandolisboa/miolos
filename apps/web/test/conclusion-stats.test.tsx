import { statsResponseSchema, type StatsResponse } from "@miolos/core";
import { messages } from "@miolos/play/i18n";
import {
  writePlayRecord,
  type BinairoPlayRecord,
  type MinesweeperPlayRecord,
  type TermoPlayRecord,
} from "@miolos/play/play/play-record";
import { render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { ConclusionStatsBody } from "../src/play/conclusion-stats";
import { ConclusionView } from "../src/play/conclusion-view";
import { TermoConclusion } from "../src/termo/termo-conclusion";

const DATE = "2026-07-30";
const ELAPSED_MS = 407_000;

const sync = vi.hoisted(() => ({
  startCompletionSync: vi.fn(() => () => undefined),
  flushPendingCompletions: vi.fn(() => Promise.resolve()),
}));
vi.mock("@miolos/play/play/sync", () => sync);

const clients = vi.hoisted(() => ({
  fetchStats: vi.fn(),
  fetchStatsCalendar: vi.fn(),
}));
vi.mock("@miolos/play/stats/stats-client", () => clients);

const streak = vi.hoisted(() => ({
  fetchStreak: vi.fn(() => Promise.resolve(undefined)),
}));
vi.mock("@miolos/play/streak/streak-client", () => streak);

function concludedBinairo(
  overrides: Partial<BinairoPlayRecord> = {},
): BinairoPlayRecord {
  return {
    v: 1,
    game: "binairo",
    date: DATE,
    entries: Array.from({ length: 64 }, () => null),
    grid: Array.from({ length: 64 }, (_unused, index) =>
      index % 2 === 0 ? 0 : 1,
    ),
    elapsedMs: ELAPSED_MS,
    hintsUsed: 0,
    concluded: true,
    pendingSync: false,
    syncOutcome: "recorded",
    ...overrides,
  };
}

type Tiles = TermoPlayRecord["guesses"][number]["tiles"];
const TERMO_MISS: Tiles = ["absent", "present", "absent", "absent", "present"];
const TERMO_WIN: Tiles = [
  "correct",
  "correct",
  "correct",
  "correct",
  "correct",
];

function wonTermo(overrides: Partial<TermoPlayRecord> = {}): TermoPlayRecord {
  return {
    v: 1,
    game: "termo",
    date: DATE,
    guesses: [
      { guess: "cafes", tiles: [...TERMO_MISS] },
      { guess: "praga", tiles: [...TERMO_WIN] },
    ],
    answer: "praga",
    outcome: "won",
    elapsedMs: 188_000,
    hintsUsed: 0,
    concluded: true,
    pendingSync: false,
    syncOutcome: "recorded",
    ...overrides,
  };
}

const lostTermo = () =>
  wonTermo({
    guesses: "abcdef".split("").map((letter) => ({
      guess: letter.repeat(5),
      tiles: [...TERMO_MISS],
    })),
    outcome: "lost",
  });

function statsWith(
  averageMs: number | null,
  averageSampleCount: number,
  todayTermoGuesses: number | null = null,
): StatsResponse {
  const zero = {
    solved: 0,
    bestMs: null,
    averageMs: null,
    averageSampleCount: 0,
    histogram: [0, 0, 0, 0, 0, 0],
  };
  return statsResponseSchema.parse({
    date: DATE,
    binairo: {
      solved: 9,
      bestMs: 238_000,
      averageMs,
      averageSampleCount,
      histogram: [1, 2, 0, 4, 1, 1],
    },
    sudoku: zero,
    nonogram: zero,
    crossword: zero,
    queens: zero,
    minesweeper: zero,
    termo: { solved: 5, distribution: [0, 1, 0, 2, 1, 0, 1] },
    perfectDays: 0,
    todayTermoGuesses,
  });
}

function renderBinairoConclusion() {
  return render(
    <ConclusionView
      game="binairo"
      date={DATE}
      copy={messages.games.binairo.conclusion}
    />,
  );
}

beforeEach(() => {
  window.localStorage.clear();

  clients.fetchStats.mockReset();
  clients.fetchStatsCalendar.mockReset();
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe("the conclusion stat block (T-WEB-S157)", () => {
  it("never mounts while the day is not on the server: pending and rejected render the absence", async () => {
    for (const syncOutcome of ["pending", "rejected"] as const) {
      window.localStorage.clear();
      clients.fetchStats.mockResolvedValue(statsWith(400_000, 3));
      writePlayRecord(
        concludedBinairo({
          pendingSync: syncOutcome === "pending",
          syncOutcome,
        }),
      );

      const { unmount } = renderBinairoConclusion();
      await screen.findByText(
        syncOutcome === "pending"
          ? messages.conclusion.sync.pending
          : messages.conclusion.sync.rejected,
      );

      expect(
        screen.queryByText(messages.stats.rows.best),
      ).not.toBeInTheDocument();
      expect(clients.fetchStats).not.toHaveBeenCalled();
      unmount();
    }
  });

  it("renders the rows, the histogram with today's bucket from the LOCAL duration, and the faster closing line", async () => {
    clients.fetchStats.mockResolvedValue(statsWith(430_000, 3));
    writePlayRecord(concludedBinairo());

    const { container } = renderBinairoConclusion();

    expect(await screen.findByText("9")).toBeInTheDocument();
    expect(screen.getByText(messages.stats.rows.best)).toBeInTheDocument();
    expect(
      screen.getByText(messages.stats.rows.solved.binairo),
    ).toBeInTheDocument();

    const today = container.querySelector("[data-today]");
    expect(today).not.toBeNull();
    expect(today).toHaveAttribute(
      "aria-label",
      messages.stats.histogram.aria("entre 6 e 8 minutos", 1),
    );

    expect(
      screen.getByText(messages.conclusion.closingFaster),
    ).toBeInTheDocument();
  });

  it("renders the slower line when the local time exceeds the average, and neither on a tie", async () => {
    clients.fetchStats.mockResolvedValue(statsWith(390_000, 2));
    writePlayRecord(concludedBinairo());
    const slower = renderBinairoConclusion();
    expect(
      await screen.findByText(messages.conclusion.closingSlower),
    ).toBeInTheDocument();
    slower.unmount();

    window.localStorage.clear();
    clients.fetchStats.mockResolvedValue(statsWith(ELAPSED_MS, 2));
    writePlayRecord(concludedBinairo());
    renderBinairoConclusion();
    await screen.findByText(messages.stats.rows.best);
    expect(
      screen.queryByText(messages.conclusion.closingFaster),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByText(messages.conclusion.closingSlower),
    ).not.toBeInTheDocument();
  });

  it("holds the closing line back until the average rests on at least two samples", async () => {
    clients.fetchStats.mockResolvedValue(statsWith(407_000, 1));
    writePlayRecord(concludedBinairo());

    renderBinairoConclusion();
    await screen.findByText(messages.stats.rows.best);

    expect(
      screen.queryByText(messages.conclusion.closingFaster),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByText(messages.conclusion.closingSlower),
    ).not.toBeInTheDocument();
  });

  it("renders Termo's distribution with today's row highlighted on a win, via the server value", async () => {
    clients.fetchStats.mockResolvedValue(statsWith(null, 0, 4));
    writePlayRecord(wonTermo());

    const { container } = render(<TermoConclusion date={DATE} />);

    expect(
      await screen.findByLabelText(messages.stats.termo.rowAria(4, 2)),
    ).toBeInTheDocument();
    const today = container.querySelector("[data-today]");
    expect(today).toHaveAttribute(
      "aria-label",
      messages.stats.termo.rowAria(4, 2),
    );

    expect(
      screen.queryByText(messages.stats.rows.best),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByText(messages.conclusion.closingFaster),
    ).not.toBeInTheDocument();
  });

  it("highlights the fail row on a loss, from the local outcome", async () => {
    clients.fetchStats.mockResolvedValue(statsWith(null, 0, null));
    writePlayRecord(lostTermo());

    const { container } = render(<TermoConclusion date={DATE} />);

    expect(
      await screen.findByLabelText(messages.stats.termo.failAria(1)),
    ).toBeInTheDocument();
    const today = container.querySelector("[data-today]");
    expect(today).toHaveAttribute(
      "aria-label",
      messages.stats.termo.failAria(1),
    );
  });

  it("T-WEB-S157a: drops the today-decorations when the server's day is not the record's — no bucket highlight, no closing line, aggregates intact", async () => {
    clients.fetchStats.mockResolvedValue({
      ...statsWith(430_000, 3),
      date: "2026-07-31",
    });
    writePlayRecord(concludedBinairo());

    const binairo = renderBinairoConclusion();
    expect(await screen.findByText("9")).toBeInTheDocument();
    expect(binairo.container.querySelector("[data-today]")).toBeNull();
    expect(
      screen.queryByText(messages.conclusion.closingFaster),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByText(messages.conclusion.closingSlower),
    ).not.toBeInTheDocument();
    binairo.unmount();

    window.localStorage.clear();
    clients.fetchStats.mockReset();
    clients.fetchStats.mockResolvedValue({
      ...statsWith(null, 0, 4),
      date: "2026-07-31",
    });
    writePlayRecord(wonTermo());
    const termo = render(<TermoConclusion date={DATE} />);
    expect(
      await screen.findByLabelText(messages.stats.termo.rowAria(4, 2)),
    ).toBeInTheDocument();
    expect(termo.container.querySelector("[data-today]")).toBeNull();
  });

  it("unmounts back to the shipped absence when the fetch settles without a value", async () => {
    clients.fetchStats.mockResolvedValue(undefined);
    writePlayRecord(concludedBinairo());

    renderBinairoConclusion();
    await waitFor(() => {
      expect(clients.fetchStats).toHaveBeenCalled();
    });

    await waitFor(() => {
      expect(
        screen.queryByText(messages.stats.rows.best),
      ).not.toBeInTheDocument();
    });
  });
});

describe("a lost timed game decorates nothing as today's (T-WEB-S922c)", () => {
  it("a lost Campo Minado gets no today bucket and no closing line, over a block that would earn both", async () => {
    const stats = statsWith(430_000, 3);
    clients.fetchStats.mockResolvedValue({
      ...stats,
      minesweeper: stats.binairo,
    });
    const lost: MinesweeperPlayRecord = {
      v: 1,
      game: "minesweeper",
      date: DATE,
      entries: Array.from({ length: 160 }, () => 0),
      hit: 3,
      elapsedMs: ELAPSED_MS,
      hintsUsed: 0,
      concluded: true,
      pendingSync: false,
      syncOutcome: "recorded",
    };
    writePlayRecord(lost);

    const { container } = render(
      <ConclusionView
        game="minesweeper"
        date={DATE}
        copy={messages.games.minesweeper.conclusion}
        lost
      />,
    );

    expect(await screen.findByText("9")).toBeInTheDocument();
    expect(container.querySelector("[data-today]")).toBeNull();
    expect(
      screen.queryByText(messages.conclusion.closingFaster),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByText(messages.conclusion.closingSlower),
    ).not.toBeInTheDocument();
  });
});

describe("each timed game's conclusion histogram is in its own minutes (T-WEB-S1006)", () => {
  it("Campo Minado and Sudoku carry their own labels and names, and 2:30 lights each game's own bar", () => {
    const stats = statsWith(null, 0);
    const cases = [
      {
        game: "minesweeper",
        labels: ["<2", "2–3", "3–4", "4–6", "6–8", ">8"],
        today: "2–3",
        todayName: "entre 2 e 3 minutos",
      },
      {
        game: "sudoku",
        labels: ["<4", "4–6", "6–8", "8–12", "12–16", ">16"],
        today: "<4",
        todayName: "menos de 4 minutos",
      },
    ] as const;
    for (const { game, labels, today, todayName } of cases) {
      const { container, unmount } = render(
        <ConclusionStatsBody
          game={game}
          date={DATE}
          stats={{
            ...stats,
            [game]: { ...stats.binairo, histogram: [1, 1, 1, 1, 1, 1] },
          }}
          elapsedMs={150_000}
          lost={false}
        />,
      );
      const bars = [...container.querySelectorAll('[role="img"]')];
      expect(bars.map((bar) => bar.textContent)).toEqual(labels);

      const lit = container.querySelector("[data-today]");
      expect(lit?.textContent).toBe(today);
      expect(lit).toHaveAttribute("aria-label", `1 jogo — ${todayName}`);
      unmount();
    }
  });
});
