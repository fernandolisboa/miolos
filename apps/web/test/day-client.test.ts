import { HINTS_PER_PUZZLE_CEILING } from "@miolos/core";
import { fetchDayTruth } from "@miolos/play/day/day-client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { jsonResponse } from "./fetch-stub";

const API_URL = "https://api.example.test";

const validBody = {
  date: "2026-08-19",
  games: {
    termo: { status: "completed" },
    sudoku: { status: "pending" },
    nonogram: { status: "played" },

    binairo: { status: "completed", elapsedMs: 407_000 },
    crossword: { status: "pending" },
    queens: { status: "pending" },
    minesweeper: { status: "pending" },
  },
};

beforeEach(() => {
  vi.stubEnv("NEXT_PUBLIC_API_URL", API_URL);
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
});

describe("fetchDayTruth (T-WEB-S234)", () => {
  it("parses a valid body against the contract, with credentials and no custom headers", async () => {
    const fetchMock = vi.fn(() =>
      Promise.resolve(jsonResponse(200, validBody)),
    );
    vi.stubGlobal("fetch", fetchMock);

    expect(await fetchDayTruth()).toEqual(validBody);

    expect(fetchMock).toHaveBeenCalledWith(`${API_URL}/day`, {
      credentials: "include",
    });
  });

  it("logs loudly and fetches nothing when NEXT_PUBLIC_API_URL is unset", async () => {
    vi.stubEnv("NEXT_PUBLIC_API_URL", undefined);
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);
    const errorSpy = vi.spyOn(console, "error").mockImplementation(() => {});

    expect(await fetchDayTruth()).toBeUndefined();

    expect(fetchMock).not.toHaveBeenCalled();
    expect(errorSpy).toHaveBeenCalledTimes(1);
  });

  it("answers undefined on 401, on 500 and on a network failure", async () => {
    for (const status of [401, 500]) {
      vi.stubGlobal(
        "fetch",
        vi.fn(() => Promise.resolve(jsonResponse(status, { error: "x" }))),
      );
      expect(await fetchDayTruth(), String(status)).toBeUndefined();
    }

    vi.stubGlobal(
      "fetch",
      vi.fn(() => Promise.reject(new TypeError("network down"))),
    );
    expect(await fetchDayTruth()).toBeUndefined();
  });

  it("drops a game and a field this build does not know (T-WEB-S1297)", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(() =>
        Promise.resolve(
          jsonResponse(200, {
            ...validBody,
            streak: 3,
            games: { ...validBody.games, xadrez: { status: "pending" } },
          }),
        ),
      ),
    );
    expect(await fetchDayTruth()).toStrictEqual(validBody);
  });

  it("answers undefined on a malformed 200 body — SILENTLY, and never a throw into the UI", async () => {
    const errorSpy = vi.spyOn(console, "error").mockImplementation(() => {});
    const malformed: readonly unknown[] = [
      { date: "2026-08-19" },
      {
        date: "2026-08-19",
        games: {
          termo: { status: "completed" },
          sudoku: { status: "pending" },
          nonogram: { status: "played" },
        },
      },
      {
        ...validBody,
        games: { ...validBody.games, sudoku: { status: "late" } },
      },

      { ...validBody, games: { ...validBody.games, sudoku: "pending" } },

      {
        ...validBody,
        games: {
          ...validBody.games,
          sudoku: { status: "played", elapsedMs: 1 },
        },
      },

      {
        ...validBody,
        games: {
          ...validBody.games,
          sudoku: { status: "pending", hintsUsed: 0 },
        },
      },
      {
        ...validBody,
        games: {
          ...validBody.games,
          sudoku: {
            status: "completed",
            hintsUsed: HINTS_PER_PUZZLE_CEILING + 1,
          },
        },
      },
      { ...validBody, date: "19/08/2026" },
      "not an object",
    ];
    for (const body of malformed) {
      vi.stubGlobal(
        "fetch",
        vi.fn(() => Promise.resolve(jsonResponse(200, body))),
      );
      expect(await fetchDayTruth(), JSON.stringify(body)).toBeUndefined();
    }

    expect(errorSpy).not.toHaveBeenCalled();
  });
});
