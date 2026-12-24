import {
  CLASSIC_LAYOUT,
  generateDailySudoku,
  nextSudokuStep,
  type SudokuPuzzle,
  type SudokuStep,
  type Weekday,
} from "@miolos/games/sudoku";
import { messages } from "@miolos/play/i18n";
import { describe, expect, it } from "vitest";

import {
  mergedGrid,
  solutionDigits,
  solvedDigits,
} from "@miolos/play/sudoku/engine";
import {
  nextSudokuHint,
  sudokuHintExplanation,
  type SudokuHintReason,
} from "@miolos/play/sudoku/hint";
import type { SudokuDigit } from "@miolos/play/sudoku/state";

const WEEKDAYS: readonly Weekday[] = [1, 2, 3, 4, 5, 6, 7];

const HEAVY = 120_000;

const EMPTY: readonly (SudokuDigit | null)[] = Array.from(
  { length: 81 },
  () => null,
);

const PUZZLES = new Map<Weekday, SudokuPuzzle>();

function puzzleFor(weekday: Weekday): SudokuPuzzle {
  const cached = PUZZLES.get(weekday);
  if (cached !== undefined) {
    return cached;
  }
  const puzzle = generateDailySudoku({ seed: 20_260_801, weekday });
  PUZZLES.set(weekday, puzzle);
  return puzzle;
}

function solutionOf(givens: readonly number[]): readonly SudokuDigit[] {
  const digits = solutionDigits(givens);
  if (digits === null) {
    throw new Error("a generated daily is uniquely solvable by construction");
  }
  return digits;
}

function lastFreeIndex(puzzle: SudokuPuzzle): number {
  return puzzle.givens.lastIndexOf(0);
}

function everyThird(
  puzzle: SudokuPuzzle,
  solution: readonly SudokuDigit[],
): readonly (SudokuDigit | null)[] {
  return solution.map((digit, index) =>
    puzzle.givens[index] === 0 && index % 3 === 0 ? digit : null,
  );
}

describe("a wrong entry is corrected before any step (T-WEB-S547)", () => {
  it(
    "fixes the wrong cell and names it a correction, on every weekday",
    () => {
      for (const weekday of WEEKDAYS) {
        const puzzle = puzzleFor(weekday);
        const solution = solutionOf(puzzle.givens);
        const wrongAt = lastFreeIndex(puzzle);
        const correct = solution[wrongAt] ?? 1;
        const entries = everyThird(puzzle, solution).map((cell, index) =>
          index === wrongAt ? (correct === 9 ? 1 : 9) : cell,
        );

        expect(
          nextSudokuHint(solution, puzzle.givens, entries, CLASSIC_LAYOUT),
        ).toEqual({
          index: wrongAt,
          value: correct,
          reason: { kind: "correction" },
          spotlight: [],
        });
      }
    },
    HEAVY,
  );
});

describe("the hint reveals the next logical step (T-WEB-S548)", () => {
  it(
    "places the step's digit on a bare and on a correct partial board, on every weekday",
    () => {
      for (const weekday of WEEKDAYS) {
        const puzzle = puzzleFor(weekday);
        const solution = solutionOf(puzzle.givens);
        for (const entries of [EMPTY, everyThird(puzzle, solution)]) {
          const step = nextSudokuStep(mergedGrid(puzzle.givens, entries));
          if (step === null) {
            throw new Error(`no step on weekday ${String(weekday)}`);
          }

          expect(
            nextSudokuHint(solution, puzzle.givens, entries, CLASSIC_LAYOUT),
          ).toEqual({
            index: step.index,
            value: solution[step.index],
            reason: { kind: "step", step },
            spotlight: step.cells,
          });
          expect(entries[step.index]).toBeNull();
          expect(puzzle.givens[step.index]).toBe(0);
        }
      }
    },
    HEAVY,
  );

  it("returns null when the board is full and right", () => {
    const puzzle = puzzleFor(1);
    const solution = solutionOf(puzzle.givens);
    const entries = solution.map((digit, index) =>
      puzzle.givens[index] === 0 ? digit : null,
    );

    expect(
      nextSudokuHint(solution, puzzle.givens, entries, CLASSIC_LAYOUT),
    ).toBeNull();
  });
});

describe("the hint falls back to the first empty cell (T-WEB-S549)", () => {
  it("when the ladder cannot move", () => {
    const solution = solutionOf(puzzleFor(1).solution);
    const blank = Array.from({ length: 81 }, () => 0);

    expect(nextSudokuStep(blank)).toBeNull();
    expect(nextSudokuHint(solution, blank, EMPTY, CLASSIC_LAYOUT)).toEqual({
      index: 0,
      value: solution[0],
      reason: { kind: "fill" },
      spotlight: [],
    });
  });

  it("when the step's digit is not the solution's", () => {
    const puzzle = puzzleFor(1);
    const relabelled = solvedDigits(
      solutionOf(puzzle.givens).map((digit) => (digit % 9) + 1),
    );
    if (relabelled === null) {
      throw new Error("a relabelled solution is still all digits");
    }
    const first = puzzle.givens.indexOf(0);

    expect(
      nextSudokuHint(relabelled, puzzle.givens, EMPTY, CLASSIC_LAYOUT),
    ).toEqual({
      index: first,
      value: relabelled[first],
      reason: { kind: "fill" },
      spotlight: [],
    });
  });
});

type SudokuReasonStep = Extract<SudokuHintReason, { kind: "step" }>;

function step(overrides: Partial<SudokuStep>): SudokuReasonStep {
  return {
    kind: "step",
    step: {
      index: 0,
      digit: 4,
      technique: "nakedSingle",
      unit: null,
      cells: [],
      after: null,
      ...overrides,
    },
  };
}

describe("every hint sentence (T-WEB-S552)", () => {
  const hidden = (
    kind: "row" | "column" | "box" | "diagonal",
    unit: number,
    index: number,
  ) =>
    ({
      index,
      technique: "hiddenSingle",
      unit: { kind, index: unit },
    }) as const;

  it("says why, and which cell, in the words the Sudoku screen already uses", () => {
    expect(
      [
        { kind: "correction" } as const,
        { kind: "fill" } as const,
        step({ index: 23 }),
        step(hidden("row", 2, 23)),
        step(hidden("column", 4, 13)),
        step(hidden("box", 8, 79)),
        step({ index: 23, after: "hiddenPair" }),
        step({ ...hidden("row", 2, 23), after: "pointing" }),
        step({ ...hidden("column", 0, 45), after: "xWingCols" }),
        step({ ...hidden("box", 0, 19), after: "nakedTriple" }),
      ].map((reason) => sudokuHintExplanation(reason)),
    ).toEqual([
      "Corrigimos um número que não fecha com as regras.",
      "Não achamos um passo lógico simples aqui, então preenchemos uma célula para você.",
      "Na linha 3, coluna 6, só o 4 cabe: a linha, a coluna e o bloco já têm os outros números.",
      "Na linha 3, o 4 só cabe na coluna 6.",
      "Na coluna 5, o 4 só cabe na linha 2.",
      "Neste bloco, o 4 só cabe na linha 9, coluna 8.",
      "Com uma técnica avançada (par escondido), só o 4 sobra na linha 3, coluna 6.",
      "Com uma técnica avançada (candidato travado), o 4 só cabe na coluna 6 da linha 3.",
      "Com uma técnica avançada (X-Wing), o 4 só cabe na linha 6 da coluna 1.",
      "Com uma técnica avançada (trio fechado), o 4 só cabe na linha 3, coluna 2 deste bloco.",
    ]);
  });

  it("names every elimination technique", () => {
    expect(messages.games.sudoku.play.hint.technique).toEqual({
      pointing: "candidato travado",
      claiming: "candidato travado",
      nakedPair: "par fechado",
      hiddenPair: "par escondido",
      nakedTriple: "trio fechado",
      hiddenTriple: "trio escondido",
      xWingRows: "X-Wing",
      xWingCols: "X-Wing",
    });
  });
});

describe("the hint names a diagonal (T-WEB-S860)", () => {
  it("says a digit fits one cell of a diagonal, with or without an elimination", () => {
    const diagonal = {
      index: 40,
      technique: "hiddenSingle",
      unit: { kind: "diagonal", index: 0 },
    } as const;
    expect(
      [step(diagonal), step({ ...diagonal, after: "pointing" })].map((reason) =>
        sudokuHintExplanation(reason),
      ),
    ).toEqual([
      "Nesta diagonal, o 4 só cabe na linha 5, coluna 5.",
      "Com uma técnica avançada (candidato travado), o 4 só cabe na linha 5, coluna 5 desta diagonal.",
    ]);
  });
});
