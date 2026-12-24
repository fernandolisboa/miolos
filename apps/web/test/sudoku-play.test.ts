import {
  dailySudokuResponseSchema,
  FREE_HINTS_PER_PUZZLE,
  type DailySudokuResponse,
} from "@miolos/core";
import { generateDailySudoku, nextSudokuStep } from "@miolos/games/sudoku";
import {
  playRecordKey,
  playRecordSchema,
  type SudokuPlayRecord,
} from "@miolos/play/play/play-record";
import { act, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { solutionDigits } from "@miolos/play/sudoku/engine";
import type { SudokuDigit } from "@miolos/play/sudoku/state";
import { useSudokuPlay } from "@miolos/play/sudoku/use-sudoku-play";
import { freeHintSteps } from "./free-hints";

const sync = vi.hoisted(() => ({
  startCompletionSync: vi.fn(() => () => undefined),
  flushPendingCompletions: vi.fn(() => Promise.resolve()),
}));
vi.mock("@miolos/play/play/sync", () => sync);

const PUZZLE = generateDailySudoku({ seed: 20_260_801, weekday: 1 });

const DATE = "2026-08-01";

const DAILY: DailySudokuResponse = dailySudokuResponseSchema.parse({
  game: "sudoku",
  date: DATE,
  givens: PUZZLE.givens,
  tier: PUZZLE.tier,
});

function solutionOf(): readonly SudokuDigit[] {
  const digits = solutionDigits(PUZZLE.givens);
  if (digits === null) {
    throw new Error("a published daily is uniquely solvable by construction");
  }
  return digits;
}

const SOLUTION = solutionOf();

function storedRecord(): SudokuPlayRecord {
  const raw = window.localStorage.getItem(playRecordKey("sudoku", DATE));
  if (raw === null) {
    throw new Error("no record was written");
  }
  const parsed = playRecordSchema.parse(JSON.parse(raw));
  if (parsed.game !== "sudoku") {
    throw new Error(`the sudoku key holds a ${parsed.game} record`);
  }
  return parsed;
}

beforeEach(() => {
  vi.clearAllMocks();
  window.localStorage.clear();
  vi.useFakeTimers();
});

afterEach(() => {
  vi.useRealTimers();
});

describe("useSudokuPlay", () => {
  it("counts the clues, not 81, on a fresh board", () => {
    const { result } = renderHook(() => useSudokuPlay(DAILY));
    act(() => {
      vi.advanceTimersByTime(0);
    });

    expect(result.current.filled).toBe(PUZZLE.clueCount);
    expect(result.current.state.hydrated).toBe(true);
    expect(result.current.hintReady).toBe(true);
  });

  it("persists an in-progress board with no grid to post", () => {
    const { result } = renderHook(() => useSudokuPlay(DAILY));
    const first = PUZZLE.givens.findIndex((cell) => cell === 0);

    act(() => {
      vi.advanceTimersByTime(0);
    });
    act(() => {
      result.current.selectCell(first);
    });
    act(() => {
      result.current.enterDigit(SOLUTION[first] ?? 1);
    });

    const record = storedRecord();

    expect(record.entries[first]).toBe(SOLUTION[first]);

    expect(record.grid).toBeUndefined();
    expect(record.concluded).toBe(false);
    expect(record.pendingSync).toBe(false);
    expect(sync.flushPendingCompletions).not.toHaveBeenCalled();
  });

  it("writes a postable completion the moment the grid closes", () => {
    const { result } = renderHook(() => useSudokuPlay(DAILY));
    act(() => {
      vi.advanceTimersByTime(0);
    });

    for (const [index, digit] of SOLUTION.entries()) {
      if (PUZZLE.givens[index] !== 0) {
        continue;
      }
      act(() => {
        result.current.selectCell(index);
      });
      act(() => {
        result.current.enterDigit(digit);
      });
    }

    expect(result.current.state.status).toBe("solved");
    expect(result.current.filled).toBe(81);

    const record = storedRecord();

    expect(record.concluded).toBe(true);
    expect(record.pendingSync).toBe(true);

    expect(record.grid).toEqual([...PUZZLE.solution]);
    expect(record.hintsUsed).toBe(0);

    expect(sync.flushPendingCompletions).toHaveBeenCalledWith(record);
  });

  it("spends every free hint, then stops, and reports which case it fired", () => {
    const { result } = renderHook(() => useSudokuPlay(DAILY));
    act(() => {
      vi.advanceTimersByTime(0);
    });

    act(() => {
      result.current.revealHint();
    });

    const [step] = freeHintSteps(
      PUZZLE.givens,
      nextSudokuStep,
      (step) => step.digit,
    );
    if (step === undefined) {
      throw new Error("no first step");
    }

    expect(result.current.state.entries[step.index]).toBe(SOLUTION[step.index]);
    expect(result.current.state.hint.reason).toEqual({ kind: "step", step });
    expect(result.current.hintReady).toBe(true);

    for (let press = 1; press <= FREE_HINTS_PER_PUZZLE; press += 1) {
      act(() => {
        result.current.revealHint();
      });
    }

    expect(result.current.hintReady).toBe(false);
    expect(result.current.state.hint.used).toBe(FREE_HINTS_PER_PUZZLE);
    expect(storedRecord().hintsUsed).toBe(FREE_HINTS_PER_PUZZLE);
  });
});
