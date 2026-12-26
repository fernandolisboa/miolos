import type { DailyPuzzleResponse, Game } from "@miolos/core";
import { generateQueens } from "@miolos/games/queens";
import { generateDailySudoku } from "@miolos/games/sudoku";
import type { SudokuDigit } from "@miolos/play/sudoku/state";
import { fireEvent, screen } from "@testing-library/react-native";

import { TODAY } from "./a-day";
import { cell, write, type openDaily } from "./open-daily";
import { digitKey, press, wrongDigit } from "./sudoku-helpers";

export type NewDaily = Exclude<Game, "termo" | "binairo">;

const seeded = { seed: 488, weekday: 1 } as const;
const sudoku = generateDailySudoku(seeded);
const queens = generateQueens(seeded);
const crowns = queens.solution.flatMap((v, i) => (v === 1 ? [i] : []));
const cellsOf = (count: number, ...filled: number[]): (0 | 1)[] =>
  Array.from({ length: count }, (_, i) => (filled.includes(i) ? 1 : 0));

const givens = sudoku.solution as readonly SudokuDigit[];
const digit = async (at: number) => {
  await fireEvent.press(cell(at));
  await press(digitKey(sudoku.solution[at]!));
};
export const tap = (id: string) =>
  fireEvent(screen.getByTestId(id), "accessibilityTap");

export const mines: Extract<DailyPuzzleResponse, { game: "minesweeper" }> = {
  game: "minesweeper",
  date: TODAY,
  rows: 16,
  columns: 10,
  // Two corners walled off from the opening.
  mines: cellsOf(160, 8, 18, 19, 148, 149, 158),
  start: 0,
};

export const picture = (rows: number[][], cols: number[][]) =>
  ({
    game: "nonogram",
    date: TODAY,
    size: 5,
    clues: { size: 5, rows, cols },
  }) as const;

// Each board is two moves from its end.
export const BOARDS: Record<
  NewDaily,
  {
    readonly puzzle: Parameters<typeof openDaily>[0];
    readonly progress: readonly [before: string, half: string];
    readonly written: number;
    readonly first: () => Promise<unknown>;
    readonly last: () => Promise<unknown>;
    readonly ticks: number;
    readonly sent: object;
    readonly why?: string;
    readonly miss?: readonly [at: number, () => Promise<unknown>];
  }
> = {
  crossword: {
    puzzle: {
      game: "crossword",
      date: TODAY,
      grid: Array.from({ length: 5 }, (_, row) =>
        Array.from({ length: 5 }, (_unused, col) =>
          row === 0 ? (["o", "i"][col] ?? null) : null,
        ),
      ),
      clues: [
        {
          number: 1,
          direction: "across",
          row: 0,
          col: 0,
          length: 2,
          clue: "Como se cumprimenta",
        },
      ],
    },
    progress: ["0 de 2", "1 de 2"],
    written: 0,
    first: () => tap("key-o"),
    last: async () => {
      await fireEvent.press(cell(1));
      await tap("key-i");
    },
    ticks: 1,
    sent: { grid: ["o", "i", ...Array.from({ length: 23 }, () => null)] },
    why: "Uma letra da pista 1 horizontal: linha 1, coluna 1.",
    miss: [0, () => tap("key-q")],
  },
  sudoku: {
    puzzle: {
      game: "sudoku",
      date: TODAY,
      tier: sudoku.tier,
      givens: givens.map((v, i) => (i < 2 ? 0 : v)),
    },
    progress: ["Fácil · 79 de 81", "Fácil · 80 de 81"],
    written: 0,
    first: () => digit(0),
    last: () => digit(1),
    ticks: 1,
    sent: { grid: sudoku.solution },
    why: "Na linha 1, coluna 1, só o 9 cabe: a linha, a coluna e o bloco já têm os outros números.",
    miss: [
      0,
      async () => {
        await fireEvent.press(cell(0));
        await press(digitKey(wrongDigit(sudoku.solution[0]!)));
      },
    ],
  },
  nonogram: {
    puzzle: picture([[2], [], [], [], []], [[1], [1], [], [], []]),
    progress: ["5 × 5 · 0 de 2", "5 × 5 · 1 de 2"],
    written: 0,
    first: () => write(0, "fill"),
    last: () => write(1, "fill"),
    ticks: 1,
    sent: { grid: cellsOf(25, 0, 1) },
    why: "A linha 2 não tem números, então a célula da coluna 1 fica marcada.",
    miss: [6, () => write(6, "fill")],
  },
  queens: {
    puzzle: {
      game: "queens",
      date: TODAY,
      size: queens.size,
      regions: [...queens.regions],
    },
    progress: [
      `${queens.size} × ${queens.size} · 0 de ${queens.size}`,
      `${queens.size} × ${queens.size} · ${queens.size - 1} de ${queens.size}`,
    ],
    written: crowns[0]!,
    first: async () => {
      for (const at of crowns.slice(0, -1)) {
        await write(at, "queen");
      }
    },
    last: () => write(crowns.at(-1)!, "queen"),
    ticks: queens.size - 1,
    sent: { grid: cellsOf(queens.size ** 2, ...crowns) },
    why: "Na região 3, só a casa da linha 1, coluna 6 ainda pode ter rainha.",
    miss: [0, () => write(0, "queen")],
  },
  minesweeper: {
    puzzle: mines,
    progress: ["6 minas", "6 minas"],
    written: 9,
    first: () => tap("cell-9"),
    last: () => tap("cell-159"),
    ticks: 1,
    sent: { hit: null },
  },
};
