import { formatElapsed, messages, routes } from "@miolos/play/i18n";
import {
  writePlayRecord,
  type SudokuPlayRecord,
  type TermoPlayRecord,
} from "@miolos/play/play/play-record";
import { render, waitFor, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import HojePage from "../app/page";
import { jsonResponse, urlOf } from "./fetch-stub";
import { tileFor } from "./hub-tile";

const DATE = "2026-07-31";
const OTHER_DATE = "2026-07-30";
const API_URL = "https://api.example.test";

const DIGITS = [1, 2, 3, 4, 5, 6, 7, 8, 9] as const;
const SUDOKU_ELAPSED_MS = 512_000;

function concludedSudoku(): SudokuPlayRecord {
  return {
    v: 1,
    game: "sudoku",
    date: DATE,
    entries: Array.from({ length: 81 }, () => null),
    grid: Array.from({ length: 9 }, () => DIGITS).flat(),
    elapsedMs: SUDOKU_ELAPSED_MS,
    hintsUsed: 0,
    concluded: true,
    pendingSync: false,
    syncOutcome: "recorded",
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

function statsBody(date: string, guesses: number | null): unknown {
  const timed = {
    solved: 0,
    bestMs: null,
    averageMs: null,
    averageSampleCount: 0,
    histogram: [0, 0, 0, 0, 0, 0],
  };
  return {
    date,
    binairo: timed,
    sudoku: timed,
    nonogram: timed,
    crossword: timed,
    queens: timed,
    minesweeper: timed,
    termo: {
      solved: guesses === null ? 0 : 1,
      distribution:
        guesses === null
          ? [0, 0, 0, 0, 0, 0, 0]
          : [0, 0, 0, 0, 0, 0, 0].map((zero, index) =>
              index === guesses - 1 ? 1 : zero,
            ),
    },
    perfectDays: 0,
    todayTermoGuesses: guesses,
  };
}

function stubFetchByUrl(stats: () => Response | Promise<Response>) {
  const fetchMock = vi.fn((input: RequestInfo | URL) =>
    Promise.resolve(
      urlOf(input) === `${API_URL}/stats`
        ? stats()
        : jsonResponse(401, { error: "no-session" }),
    ),
  );
  vi.stubGlobal("fetch", fetchMock);
  return fetchMock;
}

const cardFor = tileFor;

beforeEach(() => {
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(new Date(`${DATE}T12:00:00Z`));
  window.localStorage.clear();
  vi.stubEnv("NEXT_PUBLIC_API_URL", API_URL);
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
  vi.useRealTimers();
  vi.restoreAllMocks();
});

describe("the hub Termo tile's server-fetched result (T-WEB-S156)", () => {
  it("captions a completed Termo `em 4/6` once the value lands and the dates match", async () => {
    writePlayRecord(wonTermo());
    stubFetchByUrl(() => jsonResponse(200, statsBody(DATE, 4)));

    render(<HojePage />);

    const card = within(cardFor("termo"));
    const link = await card.findByLabelText(
      messages.hoje.doneGuessesAria(messages.games.termo.name, 4),
      { exact: false },
    );
    expect(link).toHaveAttribute("href", routes.termo);
    expect(card.getByText(messages.hoje.done)).toBeInTheDocument();
    expect(card.getByText("4/6")).toBeInTheDocument();
  });

  it("keeps the shipped name and holds the result line box open while unsettled", () => {
    writePlayRecord(wonTermo());

    stubFetchByUrl(() => new Promise<Response>(() => undefined));

    render(<HojePage />);

    const link = within(cardFor("termo")).getByLabelText(
      messages.hoje.completedAria(messages.games.termo.name),
      { exact: false },
    );
    expect(link).toHaveAttribute("href", routes.termo);

    expect(link.querySelector("[data-text]")).toHaveAttribute(
      "data-text",
      "\u00a0",
    );
  });

  it("collapses to the chip-only form on settled-null and keeps the shipped name", async () => {
    writePlayRecord(wonTermo());
    const fetchMock = stubFetchByUrl(() =>
      jsonResponse(401, { error: "no-session" }),
    );

    render(<HojePage />);
    await waitFor(() => {
      expect(fetchMock).toHaveBeenCalledWith(`${API_URL}/stats`, {
        credentials: "include",
      });
    });

    const link = within(cardFor("termo")).getByLabelText(
      messages.hoje.completedAria(messages.games.termo.name),
      { exact: false },
    );

    await waitFor(() => {
      expect(link.textContent?.replace(/\s+/g, " ")).toBe(
        `${messages.games.termo.name} ${messages.hoje.done}`,
      );
    });
  });

  it("collapses to the chip-only form when the server answers for a different SP day", async () => {
    writePlayRecord(wonTermo());
    const fetchMock = stubFetchByUrl(() =>
      jsonResponse(200, statsBody(OTHER_DATE, 4)),
    );

    render(<HojePage />);
    await waitFor(() => {
      expect(fetchMock).toHaveBeenCalledWith(`${API_URL}/stats`, {
        credentials: "include",
      });
    });

    const link = within(cardFor("termo")).getByLabelText(
      messages.hoje.completedAria(messages.games.termo.name),
      { exact: false },
    );
    await waitFor(() => {
      expect(link.textContent?.replace(/\s+/g, " ")).toBe(
        `${messages.games.termo.name} ${messages.hoje.done}`,
      );
    });
    expect(within(cardFor("termo")).queryByText("4/6")).not.toBeInTheDocument();
  });

  it("leaves a LOST termo on the generic played path, with no /stats fetch at all", async () => {
    writePlayRecord(lostTermo());
    const fetchMock = stubFetchByUrl(() =>
      jsonResponse(200, statsBody(DATE, 4)),
    );

    render(<HojePage />);

    await waitFor(() => {
      expect(fetchMock).toHaveBeenCalled();
    });

    const card = within(cardFor("termo"));
    expect(
      card.getByLabelText(messages.hoje.playedAria(messages.games.termo.name), {
        exact: false,
      }),
    ).toBeInTheDocument();
    expect(card.getByText(messages.hoje.played)).toBeInTheDocument();
    expect(
      fetchMock.mock.calls.every(
        ([input]) => urlOf(input) !== `${API_URL}/stats`,
      ),
    ).toBe(true);
  });

  it("keeps a grid game's done tile byte-identical: the duration, never a guess count", async () => {
    writePlayRecord(concludedSudoku());
    writePlayRecord(wonTermo());
    stubFetchByUrl(() => jsonResponse(200, statsBody(DATE, 4)));

    render(<HojePage />);
    await within(cardFor("termo")).findByLabelText(
      messages.hoje.doneGuessesAria(messages.games.termo.name, 4),
      { exact: false },
    );

    const sudoku = within(cardFor("sudoku"));
    const link = sudoku.getByLabelText(
      messages.hoje.doneAria(
        messages.games.sudoku.name,
        formatElapsed(SUDOKU_ELAPSED_MS),
      ),
      { exact: false },
    );
    expect(link).toHaveAttribute("href", routes.sudoku);
    expect(
      sudoku.getByText(formatElapsed(SUDOKU_ELAPSED_MS)),
    ).toBeInTheDocument();
    expect(sudoku.queryByText("4/6")).not.toBeInTheDocument();
  });
});
