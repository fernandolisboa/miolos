// @vitest-environment jsdom
import {
  crosswordCellLabel,
  clueBarText,
} from "@miolos/play/crossword/cell-view";
import { sizeChoice } from "@miolos/play/free-play/choice";
import { useFreeCrosswordBoard } from "@miolos/play/free-play/use-free-crossword-board";
import { messages } from "@miolos/play/i18n";
import { act, renderHook } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { SEVEN_DAILY } from "./crossword-seven";

const copy = messages.games.crossword.play;

describe("a Cruzadinha cell's name (T-PLAY-S1151)", () => {
  it("names the place and the letter, a block, and a wrong letter", () => {
    const cell = (blocked: boolean, value: string | null, wrong = false) =>
      crosswordCellLabel(8, 7, { blocked, value, wrong });
    expect(cell(false, null)).toBe(copy.cellAria(2, 2, null));
    expect(cell(false, "a")).toBe(copy.cellAria(2, 2, "a"));
    expect(cell(true, null)).toBe(copy.blockAria);
    expect(cell(false, "a", true)).toBe(
      messages.play.wrongCell(copy.cellAria(2, 2, "a")),
    );
  });
});

describe("the clue bar's text (T-PLAY-S1152)", () => {
  const { clues } = SEVEN_DAILY;

  it("prompts with no cell, names the entry, and is null outside one", () => {
    expect(clueBarText(clues, null, "across", 7)).toBe(copy.cluePrompt);
    expect(clueBarText(clues, 0, "down", 7)).toBe("1 vertical · pista cadeira");
    expect(clueBarText(clues, 8, "across", 7)).toBeNull();
  });
});

describe("the size choice (T-PLAY-S1153)", () => {
  it("offers both sizes and answers with a number", () => {
    const onSelect = vi.fn();
    const choice = sizeChoice(5, onSelect);
    expect(choice.options.map((option) => option.label)).toEqual([
      "5×5",
      "7×7",
    ]);
    expect(choice.selected).toBe("5");
    choice.onSelect("7");
    expect(onSelect).toHaveBeenCalledWith(7);
  });
});

describe("the free board hook (T-PLAY-S1154)", () => {
  it("starts an empty board that takes letters and hints", () => {
    const { result } = renderHook(() =>
      useFreeCrosswordBoard({ seed: 1, daily: SEVEN_DAILY }),
    );
    expect(result.current.filled).toBe(0);
    act(() => {
      result.current.typeLetter("c");
    });
    expect(result.current.filled).toBe(1);
    expect(result.current.hintReady).toBe(true);
    expect(result.current).not.toHaveProperty("dispatch");
  });
});
