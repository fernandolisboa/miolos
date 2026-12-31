import { GAMES, recordFor, TIMED_GAMES } from "@miolos/core";
import { formatElapsed, messages } from "@miolos/play/i18n";
import {
  readPlayRecord,
  writePlayRecord,
  type SudokuPlayRecord,
} from "@miolos/play/play/play-record";
import { flushPendingCompletions } from "@miolos/play/play/sync";
import { render, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import HojePage from "../app/page";
import { jsonResponse, urlOf } from "./fetch-stub";
import { tileFor } from "./hub-tile";

const DATE = "2026-07-31";
const API_URL = "https://api.example.test";
const NONOGRAM_MS = 512_000;
const DIGITS = [1, 2, 3, 4, 5, 6, 7, 8, 9] as const;

const PENDING_SUDOKU: SudokuPlayRecord = {
  v: 1,
  game: "sudoku",
  date: DATE,
  entries: Array.from({ length: 81 }, () => null),
  grid: Array.from({ length: 9 }, () => DIGITS).flat(),
  elapsedMs: 411_000,
  hintsUsed: 0,
  concluded: true,
  pendingSync: true,
  syncOutcome: "pending",
};

const TIMED = {
  solved: 1,
  bestMs: 9_000,
  averageMs: 9_000,
  averageSampleCount: 1,
  histogram: [1, 0, 0, 0, 0, 0],
};

const BODIES: Readonly<Record<string, unknown>> = {
  "/day": {
    date: DATE,
    games: {
      ...recordFor(GAMES, () => ({ status: "pending" })),
      termo: { status: "completed" },
      nonogram: { status: "completed", elapsedMs: NONOGRAM_MS, hintsUsed: 0 },
      xadrez: { status: "completed", elapsedMs: 9_000 },
    },
  },
  "/stats": {
    date: DATE,
    ...recordFor(TIMED_GAMES, () => TIMED),
    termo: { solved: 1, distribution: [0, 0, 0, 1, 0, 0, 0] },
    xadrez: TIMED,
    perfectDays: 0,
    todayTermoGuesses: 4,
  },
  "/streak": { date: DATE, streak: 12, todayCounts: true },
  "/completions": {
    game: "sudoku",
    date: DATE,
    outcome: "won",
    onTime: true,
    recorded: true,
    elapsedMs: 411_000,
    hintsUsed: 0,
    games: { xadrez: TIMED },
  },
  "/session": { userId: crypto.randomUUID(), created: false },
};

function grown(value: unknown): unknown {
  if (Array.isArray(value)) {
    return value.map(grown);
  }
  if (typeof value !== "object" || value === null) {
    return value;
  }
  return {
    ...Object.fromEntries(
      Object.entries(value).map(([key, inner]) => [key, grown(inner)]),
    ),
    addedLater: { v: 2 },
  };
}

beforeEach(() => {
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(new Date(`${DATE}T12:00:00Z`));
  window.localStorage.clear();
  vi.stubEnv("NEXT_PUBLIC_API_URL", API_URL);
  vi.stubGlobal(
    "fetch",
    vi.fn((input: RequestInfo | URL) => {
      const body = BODIES[urlOf(input).slice(API_URL.length)];
      return Promise.resolve(
        body === undefined
          ? jsonResponse(401, { error: "no-session" })
          : jsonResponse(200, grown(body)),
      );
    }),
  );
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
  vi.useRealTimers();
});

describe("a client built before an eighth game and new fields keeps working (T-WEB-S1295)", () => {
  it("Hoje shows the server's streak, day and Termo result, and counts only the games it knows", async () => {
    render(<HojePage />);

    expect(
      await screen.findByLabelText(messages.hoje.streak.aria(12)),
    ).toBeInTheDocument();
    expect(
      await within(tileFor("nonogram")).findByLabelText(
        messages.hoje.doneAria(
          messages.games.nonogram.name,
          formatElapsed(NONOGRAM_MS),
        ),
        { exact: false },
      ),
    ).toBeInTheDocument();
    expect(
      await within(tileFor("termo")).findByLabelText(
        messages.hoje.doneGuessesAria(messages.games.termo.name, 4),
        { exact: false },
      ),
    ).toBeInTheDocument();
    expect(
      screen.getByText(messages.hoje.completedOfTotal(2, GAMES.length)),
    ).toBeInTheDocument();
  });

  it("a finished game waiting in the queue settles as recorded", async () => {
    writePlayRecord(PENDING_SUDOKU);

    await flushPendingCompletions();

    expect(readPlayRecord("sudoku", DATE)).toEqual({
      ...PENDING_SUDOKU,
      pendingSync: false,
      syncOutcome: "recorded",
    });
  });
});
