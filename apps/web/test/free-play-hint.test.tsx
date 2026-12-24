import { FREE_HINTS_PER_PUZZLE } from "@miolos/core";
import { generateBinairo, nextBinairoStep } from "@miolos/games/binairo";
import { generateNonogram, nextNonogramStep } from "@miolos/games/nonogram";
import { generateQueens, nextQueensStep } from "@miolos/games/queens";
import { generateDailySudoku, nextSudokuStep } from "@miolos/games/sudoku";
import { binairoHintExplanation } from "@miolos/play/binairo/hint";
import { LEVEL_WEEKDAYS } from "@miolos/play/free-play/catalog";
import { useFreeCrossword } from "@miolos/play/free-play/use-free-crossword";
import {
  crosswordHintExplanation,
  nextCrosswordHint,
} from "@miolos/play/crossword/hint";
import { messages } from "@miolos/play/i18n";
import { nonogramHintExplanation } from "@miolos/play/nonogram/hint";
import { sudokuHintExplanation } from "@miolos/play/sudoku/hint";
import { fireEvent, render, renderHook, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { BinairoFreeScreen } from "../src/free-play/binairo-free-screen";
import { CrosswordFreeScreen } from "../src/free-play/crossword-free-screen";
import { NonogramFreeScreen } from "../src/free-play/nonogram-free-screen";
import { QueensFreeScreen } from "../src/free-play/queens-free-screen";
import { SudokuFreeScreen } from "../src/free-play/sudoku-free-screen";
import boardStyles from "../src/nonogram/nonogram-board.module.css";
import spotlightStyles from "../src/play/spotlight.module.css";
import { queensHintExplanation } from "@miolos/play/queens/hint";
import sudokuBoardStyles from "../src/sudoku/sudoku-board.module.css";
import { flushGeneration } from "./free-generation";
import { freeHintSteps, spendFreeHints } from "./free-hints";

const SEED = 20_260_812;
const WEEKDAY = LEVEL_WEEKDAYS.medio;

function stableDeps(seed: number) {
  return { pickSeed: () => seed };
}

function cellText(container: HTMLElement, index: number): string {
  return (
    container.querySelector(`[data-cell-index="${index}"]`)?.textContent ?? ""
  );
}

function cellAt(container: HTMLElement, index: number): HTMLElement {
  const cell = container.querySelector<HTMLElement>(
    `[data-cell-index="${index}"]`,
  );
  if (cell === null) {
    throw new Error(`no cell at index ${index}`);
  }
  return cell;
}

function boardText(container: HTMLElement): readonly string[] {
  return [...container.querySelectorAll("[data-cell-index]")].map(
    (cell) => cell.textContent ?? "",
  );
}

function exhaustedHint(): HTMLElement {
  const button = screen.getByText(messages.play.hint.used).closest("button");
  expect(button).toHaveAttribute("aria-disabled", "true");
  if (button === null) {
    throw new Error("the spent hint rendered no button");
  }
  return button;
}

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("three free hints per free-play puzzle, the next press inert (T-WEB-S122)", () => {
  it("Binairo: the hint writes the generator solution's cell, then stops", async () => {
    vi.stubGlobal("fetch", vi.fn());
    const puzzle = generateBinairo({ seed: SEED, weekday: WEEKDAY });
    const { container } = render(<BinairoFreeScreen deps={stableDeps(SEED)} />);
    await flushGeneration();

    const button = screen
      .getByText(messages.play.hint.available(FREE_HINTS_PER_PUZZLE))
      .closest("button");
    expect(button).toHaveAttribute("aria-disabled", "false");
    spendFreeHints();

    for (const { index } of freeHintSteps(
      puzzle.givens,
      nextBinairoStep,
      (step) => step.value,
    )) {
      expect(cellText(container, index)).toBe(String(puzzle.solution[index]));
    }
    const spent = boardText(container);
    fireEvent.click(exhaustedHint());
    expect(boardText(container)).toEqual(spent);
  });

  it("Sudoku: the hint writes the narrowed solution digit, then stops", async () => {
    vi.stubGlobal("fetch", vi.fn());
    const puzzle = generateDailySudoku({ seed: SEED, weekday: WEEKDAY });
    const { container } = render(<SudokuFreeScreen deps={stableDeps(SEED)} />);
    await flushGeneration();

    spendFreeHints();

    for (const { index } of freeHintSteps(
      puzzle.givens,
      nextSudokuStep,
      (step) => step.digit,
    )) {
      expect(cellText(container, index)).toBe(String(puzzle.solution[index]));
    }
    const spent = boardText(container);
    fireEvent.click(exhaustedHint());
    expect(boardText(container)).toEqual(spent);
  });

  it("Nonogram: the bare use-hint verb fires against the clue-derived solution", async () => {
    vi.stubGlobal("fetch", vi.fn());
    const puzzle = generateNonogram(SEED, WEEKDAY);
    const { container } = render(
      <NonogramFreeScreen deps={stableDeps(SEED)} />,
    );
    await flushGeneration();

    const marked = () =>
      container.querySelectorAll(
        `.${boardStyles.cellFilled}, .${boardStyles.cellCrossed}`,
      ).length;
    expect(puzzle.size).toBe(10);
    expect(marked()).toBe(0);

    spendFreeHints();

    expect(marked()).toBe(FREE_HINTS_PER_PUZZLE);
    fireEvent.click(exhaustedHint());
    expect(marked()).toBe(FREE_HINTS_PER_PUZZLE);
  });
});

describe("free-play Sudoku reveals and explains the next logical step (T-WEB-S554)", () => {
  it("writes the step's digit, reads out why and tints the step's cells", async () => {
    vi.stubGlobal("fetch", vi.fn());
    const puzzle = generateDailySudoku({ seed: SEED, weekday: WEEKDAY });
    const [step] = freeHintSteps(
      puzzle.givens,
      nextSudokuStep,
      (step) => step.digit,
    );
    if (step === undefined) {
      throw new Error("no first step");
    }
    const { container } = render(<SudokuFreeScreen deps={stableDeps(SEED)} />);
    await flushGeneration();

    fireEvent.click(
      screen.getByText(messages.play.hint.available(FREE_HINTS_PER_PUZZLE)),
    );

    expect(cellText(container, step.index)).toBe(String(step.digit));
    expect(container.querySelector('[aria-live="polite"]')?.textContent).toBe(
      sudokuHintExplanation({ kind: "step", step }),
    );
    const tinted = [
      ...container.querySelectorAll<HTMLElement>(
        `.${sudokuBoardStyles.cellUnit}`,
      ),
    ].map((cell) => Number(cell.dataset.cellIndex));
    expect(tinted).toEqual(
      step.cells.filter((index) => index !== step.index).sort((a, b) => a - b),
    );
  });
});

describe("free-play Binairo reveals and explains the next logical step (T-WEB-S567)", () => {
  it("writes the step's value, reads out why and tints the rule's cells until a board action", async () => {
    vi.stubGlobal("fetch", vi.fn());
    const puzzle = generateBinairo({ seed: SEED, weekday: WEEKDAY });
    const [step] = freeHintSteps(
      puzzle.givens,
      nextBinairoStep,
      (step) => step.value,
    );
    if (step === undefined) {
      throw new Error("no first step");
    }
    const { container } = render(<BinairoFreeScreen deps={stableDeps(SEED)} />);
    await flushGeneration();
    const tinted = () =>
      [
        ...container.querySelectorAll<HTMLElement>(
          `.${spotlightStyles.spotlit}`,
        ),
      ].map((cell) => Number(cell.dataset.cellIndex));

    fireEvent.click(
      screen.getByText(messages.play.hint.available(FREE_HINTS_PER_PUZZLE)),
    );

    expect(cellText(container, step.index)).toBe(String(step.value));
    expect(container.querySelector('[aria-live="polite"]')?.textContent).toBe(
      binairoHintExplanation({ kind: "step", step }),
    );
    expect(tinted()).toEqual(step.cells);

    const other = puzzle.givens.findIndex(
      (given, index) => given === null && index !== step.index,
    );
    fireEvent.click(cellAt(container, other));
    expect(tinted()).toEqual([]);
  });
});

describe("free-play Nonogram reveals and explains the next logical step (T-WEB-S571)", () => {
  it("writes the step's cell, reads out why and tints the step's line", async () => {
    vi.stubGlobal("fetch", vi.fn());
    const { clues } = generateNonogram(SEED, WEEKDAY);
    const step = nextNonogramStep(
      clues,
      Array.from({ length: clues.size ** 2 }, () => "unknown"),
    );
    if (step === null) {
      throw new Error("no first step");
    }
    const { container } = render(
      <NonogramFreeScreen deps={stableDeps(SEED)} />,
    );
    await flushGeneration();

    fireEvent.click(
      screen.getByText(messages.play.hint.available(FREE_HINTS_PER_PUZZLE)),
    );

    expect(
      container
        .querySelector(`[data-cell-index="${step.index}"]`)
        ?.classList.contains(
          (step.value === 1
            ? boardStyles.cellFilled
            : boardStyles.cellCrossed) ?? "",
        ),
    ).toBe(true);
    expect(container.querySelector('[aria-live="polite"]')?.textContent).toBe(
      nonogramHintExplanation(clues.size, { kind: "step", step }),
    );
    const tinted = [
      ...container.querySelectorAll<HTMLElement>(`.${spotlightStyles.spotlit}`),
    ].map((cell) => Number(cell.dataset.cellIndex));
    expect(tinted).toEqual(step.cells);
  });
});

describe("free-play Rainhas reveals and explains the next logical step (T-WEB-S575)", () => {
  it("places the step's queen, reads out why and tints the step's unit", async () => {
    vi.stubGlobal("fetch", vi.fn());
    const puzzle = generateQueens({ seed: SEED, weekday: WEEKDAY });
    const step = nextQueensStep(
      puzzle,
      puzzle.solution.map(() => null),
    );
    if (step === null) {
      throw new Error("no first step");
    }
    const { container } = render(<QueensFreeScreen deps={stableDeps(SEED)} />);
    await flushGeneration();

    fireEvent.click(
      screen.getByText(messages.play.hint.available(FREE_HINTS_PER_PUZZLE)),
    );

    expect(
      container.querySelector(`[data-cell-index="${step.index}"] svg`),
    ).not.toBeNull();
    expect(container.querySelector('[aria-live="polite"]')?.textContent).toBe(
      queensHintExplanation(puzzle.size, { kind: "step", step }),
    );
    const tinted = [
      ...container.querySelectorAll<HTMLElement>(`.${spotlightStyles.spotlit}`),
    ].map((cell) => Number(cell.dataset.cellIndex));
    expect(tinted).toEqual(step.cells);

    const other = container.querySelector(
      `[data-cell-index="${step.cells[0] === 0 ? 1 : 0}"]`,
    );
    if (other === null) {
      throw new Error("no cell to tap");
    }
    fireEvent.click(other, { detail: 0 });
    expect(
      container.querySelectorAll(`.${spotlightStyles.spotlit}`),
    ).toHaveLength(0);
  });
});

describe("the free crossword's free hints (T-WEB-S122a)", () => {
  it("reveals a letter of the first open pista, and the press after the last does nothing", async () => {
    vi.stubGlobal("fetch", vi.fn());
    const deps = stableDeps(SEED);
    const { result } = renderHook(() => useFreeCrossword(5, deps));
    await flushGeneration();
    const { phase } = result.current;
    if (phase.kind !== "ready") {
      throw new Error("the crossword did not generate");
    }
    const { grid, clues } = phase.puzzle.daily;
    const cells = grid.flat();
    const first =
      nextCrosswordHint(
        cells,
        clues,
        cells.map(() => null),
        null,
        "across",
        5,
      )?.index ?? -1;
    const copy = messages.games.crossword.play;
    const aria = (letter: string | null) =>
      copy.cellAria(Math.floor(first / 5) + 1, (first % 5) + 1, letter);
    const { container } = render(
      <CrosswordFreeScreen deps={stableDeps(SEED)} />,
    );
    await flushGeneration();
    const cell = () =>
      container.querySelector(`[data-cell-index="${String(first)}"]`);

    expect(cell()?.getAttribute("aria-label")).toBe(aria(null));
    fireEvent.click(
      screen.getByText(messages.play.hint.available(FREE_HINTS_PER_PUZZLE)),
    );

    expect(cell()?.getAttribute("aria-label")).toBe(aria(cells[first] ?? ""));
    for (let left = FREE_HINTS_PER_PUZZLE - 1; left > 0; left -= 1) {
      fireEvent.click(screen.getByText(messages.play.hint.available(left)));
    }
    const labels = () =>
      [...container.querySelectorAll("[data-cell-index]")].map((at) =>
        at.getAttribute("aria-label"),
      );
    const spent = labels();
    fireEvent.click(exhaustedHint());
    expect(labels()).toEqual(spent);
  });
});

describe("the free crossword's hint names its pista (T-WEB-S579)", () => {
  it("reads out the sentence for the pista it wrote a letter in", async () => {
    vi.stubGlobal("fetch", vi.fn());
    const deps = stableDeps(SEED);
    const { result } = renderHook(() => useFreeCrossword(5, deps));
    await flushGeneration();
    const { phase } = result.current;
    if (phase.kind !== "ready") {
      throw new Error("the crossword did not generate");
    }
    const { grid, clues } = phase.puzzle.daily;
    const hint = nextCrosswordHint(
      grid.flat(),
      clues,
      grid.flat().map(() => null),
      null,
      "across",
      5,
    );
    const { container } = render(
      <CrosswordFreeScreen deps={stableDeps(SEED)} />,
    );
    await flushGeneration();

    fireEvent.click(
      screen.getByText(messages.play.hint.available(FREE_HINTS_PER_PUZZLE)),
    );

    expect(hint?.reason.kind).toBe("step");
    expect(container.querySelector('[aria-live="polite"]')?.textContent).toBe(
      crosswordHintExplanation(hint?.reason ?? null, 5),
    );
  });
});
