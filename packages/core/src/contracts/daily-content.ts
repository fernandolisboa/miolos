import { z } from "zod";

import type { Game } from "../game";
import {
  binairoCellSchema,
  crosswordDirectionSchema,
  crosswordGridSchema,
  DAILY_MINESWEEPER_SIZE,
  dailyBinairoResponseSchema,
  dailyMinesweeperResponseSchema,
  dailyNonogramResponseSchema,
  dailyQueensResponseSchema,
  dailySudokuResponseSchema,
  dailyTermoResponseSchema,
  minesweeperCellIndexSchema,
  minesweeperMinesSchema,
  nonogramCluesSchema,
  nonogramSizeSchema,
  projectCrossword,
  queensRegionsSchema,
  queensSizeSchema,
  sudokuDigitSchema,
  sudokuGivenCellSchema,
  sudokuTierSchema,
  type DailyPuzzleResponse,
} from "./daily";

const binairoSolvedCellSchema = z.union([z.literal(0), z.literal(1)]);

export const binairoDailyContentSchema = z.strictObject({
  size: z.literal(8),
  seed: z.number().int().nonnegative(),
  weekday: z.number().int().min(1).max(7),
  givens: z.array(binairoCellSchema).length(64),
  solution: z.array(binairoSolvedCellSchema).length(64),
  givensCount: z.number().int(),
  requiredTier: z.union([z.literal(1), z.literal(2)]),
});

export type BinairoDailyContent = z.infer<typeof binairoDailyContentSchema>;

const sudokuSolvedCellSchema = sudokuDigitSchema;

export const sudokuDailyContentSchema = z.strictObject({
  givens: z.array(sudokuGivenCellSchema).length(81),
  solution: z.array(sudokuSolvedCellSchema).length(81),
  tier: sudokuTierSchema,
  clueCount: z.number().int(),
  seed: z.number().int().nonnegative(),
});

export type SudokuDailyContent = z.infer<typeof sudokuDailyContentSchema>;

const nonogramRevealSchema = z.strictObject({
  motifId: z.string(),
  name: z.string(),
  mirrored: z.boolean(),
  solution: z.array(z.array(z.boolean())),
});

export const nonogramDailyContentSchema = z
  .strictObject({
    game: z.literal("nonogram"),
    seed: z.number().int().nonnegative(),
    weekday: z.number().int().min(1).max(7),
    size: nonogramSizeSchema,
    clues: nonogramCluesSchema.strict(),
    reveal: nonogramRevealSchema,
  })
  .refine((c) => c.size === c.clues.size, {
    message: "size disagrees with clues.size",
  })
  .refine(
    (c) =>
      c.reveal.solution.length === c.size &&
      c.reveal.solution.every((row) => row.length === c.size),
    { message: "reveal.solution must be size x size" },
  );

export type NonogramDailyContent = z.infer<typeof nonogramDailyContentSchema>;

export const termoDailyContentSchema = z.strictObject({
  canonical: z.string().length(5),
  normalized: z.string().regex(/^[a-z]{5}$/),
});

export type TermoDailyContent = z.infer<typeof termoDailyContentSchema>;

export const crosswordDailyContentSchema = z.strictObject({
  seed: z.number().int().nonnegative(),
  grid: crosswordGridSchema,
  entries: z
    .array(
      z.strictObject({
        number: z.number().int().positive(),
        direction: crosswordDirectionSchema,
        row: z.number().int().min(0),
        col: z.number().int().min(0),
        normalized: z.string().regex(/^[a-z]+$/),
        canonical: z.string().min(1),
        clue: z.string().min(1),
      }),
    )
    .min(1),
});

export type CrosswordDailyContent = z.infer<typeof crosswordDailyContentSchema>;

export const queensDailyContentSchema = z
  .strictObject({
    size: queensSizeSchema,
    seed: z.number().int().nonnegative(),
    weekday: z.number().int().min(1).max(7),
    regions: queensRegionsSchema,
    solution: z.array(z.union([z.literal(0), z.literal(1)])),
    advancedSteps: z.number().int().nonnegative(),
  })
  .refine(
    (c) =>
      c.regions.length === c.size ** 2 && c.solution.length === c.size ** 2,
    { message: "regions and solution must hold size x size cells" },
  );

export type QueensDailyContent = z.infer<typeof queensDailyContentSchema>;

export const minesweeperDailyContentSchema = z.strictObject({
  seed: z.number().int().nonnegative(),
  weekday: z.number().int().min(1).max(7),
  rows: z.literal(DAILY_MINESWEEPER_SIZE.rows),
  columns: z.literal(DAILY_MINESWEEPER_SIZE.columns),
  mines: minesweeperMinesSchema,
  start: minesweeperCellIndexSchema,
});

export type MinesweeperDailyContent = z.infer<
  typeof minesweeperDailyContentSchema
>;

export class DailyProjectionUnsupportedError extends Error {
  readonly game: Game;

  constructor(game: Game) {
    super(
      `no daily projection is implemented for game "${game}" yet — ` +
        "see the strip table in packages/core/src/contracts/daily-content.ts",
    );
    this.name = "DailyProjectionUnsupportedError";
    this.game = game;
  }
}

export function stripDailyContent(
  game: Game,
  date: string,
  content: unknown,
): DailyPuzzleResponse {
  switch (game) {
    case "binairo": {
      const parsed = binairoDailyContentSchema.parse(content);
      return dailyBinairoResponseSchema.parse({
        game: "binairo",
        date,
        size: parsed.size,
        givens: parsed.givens,
      });
    }
    case "sudoku": {
      const parsed = sudokuDailyContentSchema.parse(content);
      return dailySudokuResponseSchema.parse({
        game: "sudoku",
        date,
        givens: parsed.givens,
        tier: parsed.tier,
      });
    }
    case "nonogram": {
      const parsed = nonogramDailyContentSchema.parse(content);
      return dailyNonogramResponseSchema.parse({
        game: "nonogram",
        date,
        size: parsed.size,
        clues: parsed.clues,
      });
    }
    case "termo": {
      termoDailyContentSchema.parse(content);
      return dailyTermoResponseSchema.parse({ game: "termo", date });
    }
    case "crossword":
      return projectCrossword(date, crosswordDailyContentSchema.parse(content));
    case "queens": {
      const parsed = queensDailyContentSchema.parse(content);
      return dailyQueensResponseSchema.parse({
        game: "queens",
        date,
        size: parsed.size,
        regions: parsed.regions,
      });
    }
    case "minesweeper": {
      const parsed = minesweeperDailyContentSchema.parse(content);
      return dailyMinesweeperResponseSchema.parse({
        game: "minesweeper",
        date,
        rows: parsed.rows,
        columns: parsed.columns,
        mines: parsed.mines,
        start: parsed.start,
      });
    }
  }
}
