import {
  dailyNonogramResponseSchema,
  dailySudokuResponseSchema,
  type DailySudokuResponse,
} from "@miolos/core";
import { generateNonogram } from "@miolos/games/nonogram";
import { generateDailySudoku } from "@miolos/games/sudoku";
import { useNonogramPlay } from "@miolos/play/nonogram/use-nonogram-play";
import {
  playRecordKey,
  playRecordSchema,
  type PlayRecord,
} from "@miolos/play/play/play-record";
import type { BoardEdits } from "@miolos/play/play/undo";
import { useSudokuPlay } from "@miolos/play/sudoku/use-sudoku-play";
import { act, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const sync = vi.hoisted(() => ({
  startCompletionSync: vi.fn(() => () => undefined),
  flushPendingCompletions: vi.fn(() => Promise.resolve()),
}));
vi.mock("@miolos/play/play/sync", () => sync);

const DATE = "2026-10-13";
const SEED = 20_261_013;
const ELAPSED_MS = 3000;

interface Play {
  readonly state: { readonly entries: readonly unknown[] };
  readonly elapsed: number;
  readonly hintReady: boolean;
  readonly edits: BoardEdits;
  readonly revealHint: () => void;
}

interface Daily<P extends Play> {
  readonly name: "sudoku" | "nonogram";
  readonly usePlay: () => P;
  readonly enter: (play: P) => void;
  readonly hintNoted: (play: P) => boolean;
}

const SUDOKU = generateDailySudoku({ seed: SEED, weekday: 1 });
const SUDOKU_DAILY: DailySudokuResponse = dailySudokuResponseSchema.parse({
  game: "sudoku",
  date: DATE,
  givens: SUDOKU.givens,
  tier: SUDOKU.tier,
});
const SUDOKU_FIRST_PLAYABLE = SUDOKU.givens.findIndex((cell) => cell === 0);

const NONOGRAM = generateNonogram(SEED, 1);
const NONOGRAM_DAILY = dailyNonogramResponseSchema.parse({
  game: "nonogram",
  date: DATE,
  size: NONOGRAM.size,
  clues: NONOGRAM.clues,
});

function storedRecord(game: "sudoku" | "nonogram"): PlayRecord {
  const raw = window.localStorage.getItem(playRecordKey(game, DATE));
  if (raw === null) {
    throw new Error("no record was written");
  }
  return playRecordSchema.parse(JSON.parse(raw));
}

beforeEach(() => {
  vi.clearAllMocks();
  window.localStorage.clear();
  vi.useFakeTimers();
});

afterEach(() => {
  vi.useRealTimers();
});

function registerDaily<P extends Play>({
  name,
  usePlay,
  enter,
  hintNoted,
}: Daily<P>) {
  describe(name, () => {
    function started() {
      const hook = renderHook(usePlay);
      act(() => {
        vi.advanceTimersByTime(0);
      });
      return hook;
    }

    it("rewrites the record with every cell undecided, the hint still spent and the clock not rewound", () => {
      const { result } = started();
      act(() => {
        enter(result.current);
      });
      act(() => {
        result.current.revealHint();
      });
      act(() => {
        vi.advanceTimersByTime(ELAPSED_MS);
      });
      expect(hintNoted(result.current)).toBe(true);

      act(() => {
        result.current.edits.onReset?.();
      });

      const record = storedRecord(name);
      expect(record.game).toBe(name);
      expect(
        "entries" in record && record.entries.every((entry) => entry === null),
      ).toBe(true);
      expect(record.hintsUsed).toBe(1);
      expect(record.elapsedMs).toBeGreaterThanOrEqual(ELAPSED_MS);
      expect(result.current.elapsed).toBeGreaterThanOrEqual(ELAPSED_MS);
      expect(hintNoted(result.current)).toBe(false);
      expect(result.current.hintReady).toBe(true);
    });

    it("writes nothing when no cell is decided yet", () => {
      const { result } = started();
      const setItem = vi.spyOn(Storage.prototype, "setItem");

      expect(result.current.edits.onReset).toBeNull();
      act(() => {
        result.current.edits.onReset?.();
      });

      expect(setItem).not.toHaveBeenCalled();
      setItem.mockRestore();
    });
  });
}

describe("Recomeçar on a daily board rewrites the play record (T-WEB-S516)", () => {
  registerDaily({
    name: "sudoku",
    usePlay: () => useSudokuPlay(SUDOKU_DAILY),
    enter: (play) => {
      play.selectCell(SUDOKU_FIRST_PLAYABLE);
      play.enterDigit(9);
    },
    hintNoted: (play) => play.state.hint.reason !== null,
  });
  registerDaily({
    name: "nonogram",
    usePlay: () => useNonogramPlay(NONOGRAM_DAILY),
    enter: (play) => {
      play.selectCell(0);
      play.enterValue(1);
    },
    hintNoted: (play) => play.state.hint.reason !== null,
  });
});
