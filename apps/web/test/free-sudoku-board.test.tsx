import { dailySudokuResponseSchema } from "@miolos/core";
import { generateSudokuVariant } from "@miolos/games/sudoku-variants";
import { FREE_PLAY_DATE } from "@miolos/play/free-play/catalog";
import type { FreeSudokuPuzzle } from "@miolos/play/free-play/use-free-sudoku";
import { useFreeSudokuBoard } from "@miolos/play/free-play/use-free-sudoku-board";
import { solvedDigits } from "@miolos/play/sudoku/engine";
import { noteDigits } from "@miolos/play/sudoku/notes";
import type { SudokuDigit } from "@miolos/play/sudoku/state";
import { readSettings, writeSettings } from "@miolos/play/settings/settings";
import { act, renderHook } from "@testing-library/react";
import { beforeEach, describe, expect, it } from "vitest";

const generated = generateSudokuVariant({
  seed: 482,
  weekday: 1,
  variant: "diagonal",
});
const { seed, tier, givens, layout } = generated;
const solution = solvedDigits(generated.solution)!;
const PUZZLE: FreeSudokuPuzzle = {
  seed,
  layout,
  solution,
  daily: dailySudokuResponseSchema.parse({
    game: "sudoku",
    date: FREE_PLAY_DATE,
    givens,
    tier,
  }),
};
const GIVEN = givens.filter((cell) => cell !== 0).length;
const OPEN = givens.indexOf(0);
const RIGHT = solution[OPEN]!;
const WRONG = ((RIGHT % 9) + 1) as SudokuDigit;

const board = () => renderHook(() => useFreeSudokuBoard(PUZZLE)).result;

beforeEach(() => {
  window.localStorage.clear();
});

describe("the free Sudoku board outside any screen (T-PLAY-S1095)", () => {
  it("opens ready to play on the puzzle's layout and is solved by writes", () => {
    const result = board();
    expect(result.current.state).toMatchObject({
      status: "playing",
      hydrated: true,
      layout,
    });
    expect(result.current.filled).toBe(GIVEN);
    expect(result.current.total).toBe(81);

    for (const [index, digit] of solution.entries()) {
      if (givens[index] === 0) {
        act(() => {
          result.current.writeDigit(index, digit);
        });
      }
    }

    expect(result.current.filled).toBe(81);
    expect(result.current.state.status).toBe("solved");
  });

  it("(T-PLAY-S1095a) hands the screen its hint line", () => {
    const result = board();
    expect(result.current.hint).toMatchObject({
      used: 0,
      explain: null,
      cell: null,
      ready: true,
    });

    act(() => {
      result.current.hint.onReveal();
    });

    const { used, explain, cell } = result.current.hint;
    expect(used).toBe(1);
    expect(explain).not.toBeNull();
    expect(cell).toBe(result.current.state.hint.lastIndex);
  });
});

describe("the writers a screen reader calls (T-PLAY-S1096)", () => {
  it("writes the digit, keeps it on a repeat, and erases it", () => {
    const result = board();
    for (let time = 0; time < 2; time += 1) {
      act(() => {
        result.current.writeDigit(OPEN, RIGHT);
      });
      expect(result.current.state.entries[OPEN]).toBe(RIGHT);
      expect(result.current.state.selected).toBe(OPEN);
      expect(result.current.state.history.steps).toHaveLength(1);
    }

    for (let time = 0; time < 2; time += 1) {
      act(() => {
        result.current.eraseCell(OPEN);
      });
      expect(result.current.state.entries[OPEN]).toBeNull();
      expect(result.current.state.history.steps).toHaveLength(2);
    }
  });

  it("(T-PLAY-S1096a) in Rascunho adds a note once and never removes it", () => {
    const result = board();
    act(() => {
      result.current.input.toggleNoting();
    });
    for (const digit of [RIGHT, RIGHT, WRONG]) {
      act(() => {
        result.current.writeDigit(OPEN, digit);
      });
    }

    expect(result.current.state.entries[OPEN]).toBeNull();
    expect(noteDigits(result.current.state.notes[OPEN]!)).toEqual(
      [RIGHT, WRONG].sort(),
    );

    act(() => {
      result.current.eraseCell(OPEN);
    });
    expect(result.current.state.notes[OPEN]).toBe(0);
  });

  it("(T-PLAY-S1096b) has a wrong digit judged at once, not held as a tap", () => {
    writeSettings({ ...readSettings(), mistakeLimit: true });
    const result = board();
    act(() => {
      result.current.writeDigit(OPEN, WRONG);
    });

    expect(result.current.state.mistakes).toMatchObject({
      cells: [OPEN],
      held: null,
    });
  });

  it("(T-PLAY-S1096c) leaves a given as it was", () => {
    const result = board();
    const fixed = givens.findIndex((cell) => cell !== 0);
    act(() => {
      result.current.writeDigit(fixed, WRONG);
    });
    act(() => {
      result.current.eraseCell(fixed);
    });

    expect(result.current.filled).toBe(GIVEN);
    expect(result.current.state.history.steps).toHaveLength(0);
  });
});
