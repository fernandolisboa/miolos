"use client";

import type { DailyQueensResponse, QueensSize } from "@miolos/core";
import { dailyQueensResponseSchema } from "@miolos/core";
import { generateQueens, QUEENS_WEEKDAY_CRITERIA } from "@miolos/games/queens";

import { FREE_PLAY_DATE, LEVEL_WEEKDAYS, type FreePlayLevel } from "./catalog";
import {
  useFreeGeneration,
  type FreeGame,
  type FreeGeneration,
  type FreeGenerationDeps,
} from "./use-free-generation";

export interface FreeQueensPuzzle {
  readonly seed: number;
  readonly daily: DailyQueensResponse;
}

export type FreeQueensDeps = FreeGenerationDeps<typeof generateQueens>;

const FREE_QUEENS: FreeGame<typeof generateQueens, FreeQueensPuzzle> = {
  generate: generateQueens,
  build: async (generate, draw, level) => {
    const puzzle = await generate({
      seed: draw(),
      weekday: LEVEL_WEEKDAYS[level],
    });
    const daily = dailyQueensResponseSchema.parse({
      game: "queens",
      date: FREE_PLAY_DATE,
      size: puzzle.size,
      regions: puzzle.regions,
    });

    return { seed: puzzle.seed, daily };
  },
};

export function freeQueensSize(level: FreePlayLevel): QueensSize {
  return QUEENS_WEEKDAY_CRITERIA[LEVEL_WEEKDAYS[level]].size;
}

export function useFreeQueens(
  level: FreePlayLevel,
  deps?: FreeQueensDeps,
): FreeGeneration<FreeQueensPuzzle> {
  return useFreeGeneration(level, FREE_QUEENS, deps);
}
