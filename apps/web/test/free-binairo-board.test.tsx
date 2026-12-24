import { generateBinairo } from "@miolos/games/binairo";
import { FREE_PLAY_DATE } from "@miolos/play/free-play/catalog";
import { useFreeBinairoBoard } from "@miolos/play/free-play/use-free-binairo-board";
import { act, renderHook } from "@testing-library/react";
import { beforeEach, describe, expect, it } from "vitest";

const { seed, size, givens, solution } = generateBinairo({
  seed: 479,
  weekday: 1,
});
const PUZZLE = {
  seed,
  solution,
  daily: {
    game: "binairo" as const,
    date: FREE_PLAY_DATE,
    size,
    givens: [...givens],
  },
};
const GIVEN = givens.filter((cell) => cell !== null).length;

beforeEach(() => {
  window.localStorage.clear();
});

describe("the free Binairo board outside any screen (T-PLAY-S736)", () => {
  it("opens ready to play, counts the filled cells and is solved by taps", () => {
    const { result } = renderHook(() => useFreeBinairoBoard(PUZZLE));
    expect(result.current.state).toMatchObject({
      status: "playing",
      hydrated: true,
    });
    expect(result.current.filled).toBe(GIVEN);

    for (const [index, value] of solution.entries()) {
      if (givens[index] !== null) {
        continue;
      }
      const taps = value === 1 ? 1 : 2;
      for (let tap = 0; tap < taps; tap += 1) {
        act(() => {
          result.current.controls.tapCell(index, "tap");
        });
      }
    }

    expect(result.current.filled).toBe(solution.length);
    expect(result.current.state.status).toBe("solved");
  });

  it("(T-PLAY-S736a) hands the screen its hint line and its cell total", () => {
    const { result } = renderHook(() => useFreeBinairoBoard(PUZZLE));
    expect(result.current.total).toBe(64);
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
