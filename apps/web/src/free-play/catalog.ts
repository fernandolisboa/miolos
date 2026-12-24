import type { NonogramSize } from "@miolos/core";
import type { Weekday } from "@miolos/games";
import { platform } from "@miolos/play/platform";

export const FREE_PLAY_LEVELS = ["leve", "medio", "dificil"] as const;
export type FreePlayLevel = (typeof FREE_PLAY_LEVELS)[number];

export const DEFAULT_FREE_PLAY_LEVEL: FreePlayLevel = "medio";

export const NONOGRAM_LEVEL_SIZES: Readonly<
  Record<FreePlayLevel, NonogramSize>
> = { leve: 5, medio: 10, dificil: 15 };

export const NONOGRAM_VARIANTS = ["classico", "cores"] as const;
export type NonogramVariant = (typeof NONOGRAM_VARIANTS)[number];

export const LEVEL_WEEKDAYS: Readonly<Record<FreePlayLevel, Weekday>> = {
  leve: 1,
  medio: 4,
  dificil: 7,
};

export function pickSeed(): number {
  return platform().runtime.randomSeed();
}

export const FREE_PLAY_DATE = "1970-01-01";
