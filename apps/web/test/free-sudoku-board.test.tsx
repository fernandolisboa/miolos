import { useFreeSudokuBoard } from "@miolos/play/free-play/use-free-sudoku-board";
import { act, renderHook } from "@testing-library/react";
import { beforeEach, describe, expect, it } from "vitest";

import { FREE_SUDOKU } from "./free-sudoku-puzzle";

const {
  layout,
  solution,
  daily: { givens },
} = FREE_SUDOKU;
const GIVEN = givens.filter((cell) => cell !== 0).length;

const board = () => renderHook(() => useFreeSudokuBoard(FREE_SUDOKU)).result;

beforeEach(() => {
  window.localStorage.clear();
});

describe("the free Sudoku board outside any screen (T-PLAY-S1095)", () => {
  it("opens ready to play on the puzzle's layout and is solved by its input", () => {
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
          result.current.input.selectCell(index);
          result.current.input.enterDigit(digit);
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
