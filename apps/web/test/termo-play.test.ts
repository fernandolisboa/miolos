import { termoGuessRequestSchema, type DailyTermoResponse } from "@miolos/core";
import { isValidGuess, MAX_GUESSES } from "@miolos/games/termo";
import { messages } from "@miolos/play/i18n";
import {
  playRecordKey,
  playRecordSchema,
  type TermoPlayRecord,
} from "@miolos/play/play/play-record";
import { act, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { z } from "zod";

import { useTermoPlay } from "@miolos/play/termo/use-termo-play";
import { jsonResponse } from "./fetch-stub";

const sync = vi.hoisted(() => ({
  startCompletionSync: vi.fn(() => () => undefined),
  flushPendingCompletions: vi.fn(() => Promise.resolve()),
}));
vi.mock("@miolos/play/play/sync", () => sync);

const API_URL = "https://api.example.test";
const DATE = "2026-07-30";
const DAILY: DailyTermoResponse = { game: "termo", date: DATE };
const ANSWER = "praga";

const GUESSES = ["abaco", "banho", "cerca", "dorme", "festa", "gente"] as const;

type Tiles = TermoPlayRecord["guesses"][number]["tiles"];
const MISS: Tiles = ["absent", "present", "absent", "absent", "present"];
const WIN: Tiles = ["correct", "correct", "correct", "correct", "correct"];

function stubJudge(winOn: number | null) {
  const fetchMock = vi.fn((...args: unknown[]) => {
    const url = String(args[0]);
    if (url.endsWith("/session")) {
      return Promise.resolve(
        jsonResponse(200, { userId: crypto.randomUUID(), created: true }),
      );
    }

    const init = z.object({ body: z.string() }).parse(args[1]);
    const guesses = termoGuessRequestSchema.parse(
      JSON.parse(init.body),
    ).guesses;
    const won = winOn !== null && guesses.length === winOn;
    const lost = winOn === null && guesses.length === MAX_GUESSES;
    return Promise.resolve(
      jsonResponse(200, {
        game: "termo",
        date: DATE,
        tiles: guesses.map((_unused, index) =>
          won && index === guesses.length - 1 ? [...WIN] : [...MISS],
        ),
        status: won ? "won" : lost ? "lost" : "playing",
        ...(won || lost ? { answer: ANSWER } : {}),
      }),
    );
  });
  vi.stubGlobal("fetch", fetchMock);
  return fetchMock;
}

function stubSilence() {
  const fetchMock = vi.fn((...args: unknown[]) =>
    String(args[0]).endsWith("/session")
      ? Promise.resolve(
          jsonResponse(200, { userId: crypto.randomUUID(), created: true }),
        )
      : new Promise<Response>(() => undefined),
  );
  vi.stubGlobal("fetch", fetchMock);
  return fetchMock;
}

function stubOffline() {
  const fetchMock = vi.fn((...args: unknown[]) =>
    String(args[0]).endsWith("/session")
      ? Promise.resolve(
          jsonResponse(200, { userId: crypto.randomUUID(), created: true }),
        )
      : Promise.reject(new TypeError("Failed to fetch")),
  );
  vi.stubGlobal("fetch", fetchMock);
  return fetchMock;
}

function guessPosts(fetchMock: ReturnType<typeof stubOffline>): number {
  return fetchMock.mock.calls.filter(([url]) =>
    String(url).endsWith("/termo/guess"),
  ).length;
}

function storedRecord(): TermoPlayRecord {
  const raw = window.localStorage.getItem(playRecordKey("termo", DATE));
  if (raw === null) {
    throw new Error("no record was written");
  }
  const parsed = playRecordSchema.parse(JSON.parse(raw));
  if (parsed.game !== "termo") {
    throw new Error(`the termo key holds a ${parsed.game} record`);
  }
  return parsed;
}

async function flush() {
  for (let turn = 0; turn < 12; turn += 1) {
    await Promise.resolve();
  }
}

async function play(
  result: { current: ReturnType<typeof useTermoPlay> },
  word: string,
) {
  for (const letter of word) {
    act(() => {
      result.current.type(letter);
    });
  }
  await act(async () => {
    result.current.submit();
    await flush();
  });
}

beforeEach(() => {
  vi.clearAllMocks();
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  window.localStorage.clear();
  vi.stubEnv("NEXT_PUBLIC_API_URL", API_URL);
  vi.useFakeTimers({ shouldAdvanceTime: false });
});

afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

describe("the record a play-through writes (T-WEB-S77)", () => {
  it("writes `answer` EXACTLY when the board closes, on both sides", () => {
    const setItem = vi.spyOn(Storage.prototype, "setItem");
    stubJudge(2);

    return (async () => {
      const { result } = renderHook(() => useTermoPlay(DAILY));
      act(() => {
        vi.advanceTimersByTime(0);
      });
      await play(result, GUESSES[0]);
      await play(result, ANSWER);

      const written = setItem.mock.calls.map(([, value]) => value);
      setItem.mockRestore();

      const records = written.map((raw): TermoPlayRecord => {
        const parsed = playRecordSchema.parse(JSON.parse(raw));
        if (parsed.game !== "termo") {
          throw new Error(`a ${parsed.game} record on the termo key`);
        }
        return parsed;
      });

      expect(
        records.filter((entry) => !entry.concluded).length,
      ).toBeGreaterThan(0);
      expect(records.filter((entry) => entry.concluded).length).toBeGreaterThan(
        0,
      );

      for (const entry of records) {
        expect(entry.answer === undefined).toBe(!entry.concluded);
        expect(entry.outcome === undefined).toBe(!entry.concluded);
      }
    })();
  });

  it('closes a WIN with `outcome: "won"`, derived from the status', async () => {
    stubJudge(2);
    const { result } = renderHook(() => useTermoPlay(DAILY));
    act(() => {
      vi.advanceTimersByTime(0);
    });

    await play(result, GUESSES[0]);
    await play(result, ANSWER);

    expect(result.current.state.status).toBe("solved");
    const record = storedRecord();
    expect(record).toMatchObject({
      concluded: true,
      pendingSync: true,
      outcome: "won",
      answer: ANSWER,
      hintsUsed: 0,
    });
    expect(record.guesses.map((row) => row.guess)).toEqual([
      GUESSES[0],
      ANSWER,
    ]);

    expect(record.guesses[1]?.tiles).toEqual([...WIN]);

    expect(sync.flushPendingCompletions).toHaveBeenCalledWith(record);
  });

  it('closes a LOSS with `outcome: "lost"` and six judged rows', async () => {
    stubJudge(null);
    const { result } = renderHook(() => useTermoPlay(DAILY));
    act(() => {
      vi.advanceTimersByTime(0);
    });

    for (const guess of GUESSES) {
      await play(result, guess);
    }

    expect(result.current.state.status).toBe("lost");
    const record = storedRecord();
    expect(record).toMatchObject({
      concluded: true,
      pendingSync: true,
      outcome: "lost",
      answer: ANSWER,
    });
    expect(record.guesses).toHaveLength(MAX_GUESSES);
  });
});

describe("persistDeps is [state.guesses] (T-WEB-S84)", () => {
  it("writes NOTHING on a tick, and nothing on a keystroke", async () => {
    stubJudge(null);
    const { result } = renderHook(() => useTermoPlay(DAILY));
    act(() => {
      vi.advanceTimersByTime(0);
    });

    await play(result, GUESSES[0]);

    const setItem = vi.spyOn(Storage.prototype, "setItem");
    act(() => {
      vi.advanceTimersByTime(10_000);
    });
    expect(setItem, "ten ticks").not.toHaveBeenCalled();

    for (const letter of GUESSES[1]) {
      act(() => {
        result.current.type(letter);
      });
    }
    act(() => {
      result.current.erase();
    });
    expect(setItem, "five keystrokes and an erase").not.toHaveBeenCalled();
    setItem.mockRestore();
  });

  it("writes exactly ONCE per judged guess", async () => {
    stubJudge(null);
    const { result } = renderHook(() => useTermoPlay(DAILY));
    act(() => {
      vi.advanceTimersByTime(0);
    });
    await play(result, GUESSES[0]);

    const setItem = vi.spyOn(Storage.prototype, "setItem");
    await play(result, GUESSES[1]);

    expect(setItem).toHaveBeenCalledTimes(1);
    setItem.mockRestore();
    expect(storedRecord().guesses).toHaveLength(2);
  });
});

describe("an un-judged guess never reaches storage (T-WEB-S85)", () => {
  it("keeps the pending row out of the record while the verdict is outstanding", async () => {
    stubJudge(null);
    const { result } = renderHook(() => useTermoPlay(DAILY));
    act(() => {
      vi.advanceTimersByTime(0);
    });
    await play(result, GUESSES[0]);
    expect(storedRecord().guesses).toHaveLength(1);

    stubSilence();
    for (const letter of GUESSES[1]) {
      act(() => {
        result.current.type(letter);
      });
    }
    await act(async () => {
      result.current.submit();
      await flush();
    });

    expect(result.current.state.pending).toBe(GUESSES[1]);
    expect(result.current.heldRow).toBe(1);
    expect(result.current.activeRow).toBeNull();

    expect(storedRecord().guesses).toHaveLength(1);
    expect(JSON.stringify(storedRecord())).not.toContain(GUESSES[1]);
  });

  it("never persists the draft either", async () => {
    stubJudge(null);
    const { result } = renderHook(() => useTermoPlay(DAILY));
    act(() => {
      vi.advanceTimersByTime(0);
    });
    await play(result, GUESSES[0]);

    for (const letter of GUESSES[1]) {
      act(() => {
        result.current.type(letter);
      });
    }

    expect(result.current.state.draft.join("")).toBe(GUESSES[1]);
    expect(JSON.stringify(storedRecord())).not.toContain(GUESSES[1]);
  });
});

const PROFANITY = "merda";

function postedGuesses(fetchMock: ReturnType<typeof vi.fn>): string[][] {
  return fetchMock.mock.calls
    .filter((call) => String(call[0]).endsWith("/termo/guess"))
    .map(
      (call) =>
        termoGuessRequestSchema.parse(
          JSON.parse(z.object({ body: z.string() }).parse(call[1]).body),
        ).guesses,
    );
}

describe("a held turn goes out again when the connection returns (T-WEB-S1560)", () => {
  it("re-posts the held word once, and not after the board is gone", async () => {
    vi.spyOn(console, "error").mockImplementation(() => undefined);
    const offline = stubOffline();
    const { result, unmount } = renderHook(() => useTermoPlay(DAILY));
    act(() => {
      vi.advanceTimersByTime(0);
    });
    await play(result, GUESSES[0]);
    expect(result.current.state.held).toBe(true);
    const online = () =>
      act(async () => {
        window.dispatchEvent(new Event("online"));
        await flush();
      });

    const asked = guessPosts(offline);
    await online();
    expect(guessPosts(offline)).toBe(asked + 1);
    expect(result.current.state.held).toBe(true);

    const judge = stubJudge(null);
    await online();
    expect(guessPosts(judge)).toBe(1);
    expect(result.current.state.guesses.map((row) => row.guess)).toEqual([
      GUESSES[0],
    ]);

    const held = stubOffline();
    await play(result, GUESSES[1]);
    unmount();
    const before = guessPosts(held);
    await online();
    expect(guessPosts(held)).toBe(before);
  });
});

describe("the daily and archive board post a profanity form, and the server's 200 plays it (T-WEB-S1075)", () => {
  it("posts the typed form and plays the judged row", async () => {
    expect(isValidGuess(PROFANITY)).toBe(false);
    const fetchMock = stubJudge(null);
    const { result } = renderHook(() => useTermoPlay(DAILY));
    act(() => {
      vi.advanceTimersByTime(0);
    });
    await play(result, PROFANITY);

    expect(postedGuesses(fetchMock)).toEqual([[PROFANITY]]);
    expect(result.current.state.guesses.map((row) => row.guess)).toEqual([
      PROFANITY,
    ]);
    expect(result.current.state.notice).toBeNull();
  });
});

describe("the server's 422 invalid-guess on a profanity form says “não está na lista” (T-WEB-S1076)", () => {
  it("shows the notice and gives the draft back", async () => {
    const fetchMock = vi.fn((...args: unknown[]) =>
      Promise.resolve(
        String(args[0]).endsWith("/session")
          ? jsonResponse(200, { userId: crypto.randomUUID(), created: true })
          : jsonResponse(422, { error: "invalid-guess" }),
      ),
    );
    vi.stubGlobal("fetch", fetchMock);
    const { result } = renderHook(() => useTermoPlay(DAILY));
    act(() => {
      vi.advanceTimersByTime(0);
    });
    await play(result, PROFANITY);

    expect(postedGuesses(fetchMock)).toEqual([[PROFANITY]]);
    expect(result.current.state.notice).toBe(
      messages.games.termo.play.notInList,
    );
    expect(result.current.state.draft.join("")).toBe(PROFANITY);
    expect(result.current.state.pending).toBeNull();
    expect(result.current.state.guesses).toEqual([]);
    expect(result.current.activeRow).toBe(0);
  });
});

describe("a guess goes out once per submit (T-PLAY-S1282)", () => {
  it("is not posted again while the clock ticks over a verdict on the network", async () => {
    const fetchMock = stubSilence();
    const { result } = renderHook(() => useTermoPlay(DAILY));
    act(() => {
      vi.advanceTimersByTime(0);
    });
    await play(result, GUESSES[0]);
    const armed = result.current.state;

    await act(async () => {
      vi.advanceTimersByTime(5_000);
      await flush();
    });

    expect(result.current.state).not.toBe(armed);
    expect(result.current.state.pending).toBe(GUESSES[0]);
    expect(postedGuesses(fetchMock)).toEqual([[GUESSES[0]]]);
  });
});
