import { dailyNonogramResponseSchema } from "@miolos/core";
import { generateColoredNonogram } from "@miolos/games/colored-nonogram";
import { generateNonogram } from "@miolos/games/nonogram";
import { useFreeColoredNonogramBoard } from "@miolos/play/colored-nonogram/use-free-colored-nonogram-board";
import { FREE_PLAY_DATE } from "@miolos/play/free-play/catalog";
import { useFreeNonogramBoard } from "@miolos/play/free-play/use-free-nonogram-board";
import { solutionMarks } from "@miolos/play/nonogram/engine";
import { act, renderHook } from "@testing-library/react";
import { beforeEach, describe, expect, it } from "vitest";

const { clues } = generateNonogram(483, 1);
const DAILY = dailyNonogramResponseSchema.parse({
  game: "nonogram",
  date: FREE_PLAY_DATE,
  size: 5,
  clues,
});
const colored = generateColoredNonogram(483, 5);
const painted = (cells: readonly number[]) =>
  cells.filter((cell) => cell !== 0).length;

const plainBoard = () =>
  renderHook(() =>
    useFreeNonogramBoard({
      seed: 483,
      daily: DAILY,
      tones: "r".repeat(25),
    }),
  ).result;
const coloredBoard = () =>
  renderHook(() =>
    useFreeColoredNonogramBoard({ ...colored, date: FREE_PLAY_DATE }),
  ).result;

beforeEach(() => {
  window.localStorage.clear();
});

describe("the free Nonogram boards outside any screen", () => {
  it("(T-PLAY-S1193) Clássico opens ready to play, counts its fills and ends with the picture", () => {
    const result = plainBoard();
    const solution = solutionMarks(clues)!;
    expect(result.current.state).toMatchObject({
      status: "playing",
      hydrated: true,
    });
    expect(result.current.readouts).toMatchObject({
      filled: 0,
      target: painted(solution),
      picture: null,
    });

    for (const [index, cell] of solution.entries()) {
      if (cell === 1) {
        act(() => {
          result.current.controls.selectCell(index);
          result.current.controls.enterValue(1);
        });
      }
    }

    expect(result.current.readouts.filled).toBe(painted(solution));
    expect(result.current.readouts.picture).toEqual({
      size: 5,
      cells: solution,
      tones: "r".repeat(25),
    });
  });

  it("(T-PLAY-S1194) Cores ends with the picture's cells and its own tones", () => {
    const result = coloredBoard();
    expect(result.current.readouts).toMatchObject({
      filled: 0,
      target: painted(colored.solution),
      picture: null,
    });

    for (const [index, tone] of colored.solution.entries()) {
      if (tone !== 0) {
        act(() => {
          result.current.controls.setTone(tone);
        });
        act(() => {
          result.current.controls.selectCell(index);
          result.current.controls.enterValue(1);
        });
      }
    }

    expect(result.current.readouts.picture).toEqual({
      size: 5,
      cells: colored.solution.map((tone) => (tone === 0 ? 0 : 1)),
      tones: colored.tones,
    });
  });

  it.each([
    ["Clássico", plainBoard],
    ["Cores", coloredBoard],
  ])("(T-PLAY-S1195) %s hands the screen its hint line", (_name, board) => {
    const result = board();
    expect(result.current.readouts.hint).toMatchObject({
      used: 0,
      explain: null,
      cell: null,
      ready: true,
    });

    act(() => {
      result.current.readouts.hint.onReveal();
    });

    const { used, explain, cell } = result.current.readouts.hint;
    expect(used).toBe(1);
    expect(explain).not.toBeNull();
    expect(cell).toBe(result.current.state.hint.lastIndex);
  });
});
