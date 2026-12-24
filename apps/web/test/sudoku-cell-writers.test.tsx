import { useFreeSudokuBoard } from "@miolos/play/free-play/use-free-sudoku-board";
import { readSettings, writeSettings } from "@miolos/play/settings/settings";
import { noteDigits } from "@miolos/play/sudoku/notes";
import type { SudokuDigit } from "@miolos/play/sudoku/state";
import { useCellWriters } from "@miolos/play/sudoku/use-cell-writers";
import { act, renderHook } from "@testing-library/react";
import { beforeEach, describe, expect, it } from "vitest";

import { FREE_SUDOKU } from "./free-sudoku-puzzle";

const {
  solution,
  daily: { givens },
} = FREE_SUDOKU;
const OPEN = givens.indexOf(0);
const RIGHT = solution[OPEN]!;
const WRONG = ((RIGHT % 9) + 1) as SudokuDigit;

const board = () =>
  renderHook(() => {
    const { state, input } = useFreeSudokuBoard(FREE_SUDOKU);
    return { state, input, ...useCellWriters(state, input) };
  }).result;

beforeEach(() => {
  window.localStorage.clear();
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

    expect(result.current.state.entries).toEqual(givens.map(() => null));
    expect(result.current.state.history.steps).toHaveLength(0);
  });
});
