import type { Game } from "@miolos/core";
import { useSyncExternalStore } from "react";
import { z } from "zod";

import { platform } from "../platform";
import { DAY_GAMES } from "../play/day-games";
import { safely } from "../safely";

const STORAGE_KEY = "miolos-settings";

const flag = (fallback: boolean) => z.boolean().catch(fallback);

export const BINAIRO_FIRST_VALUES = [1, 0] as const;

export const NONOGRAM_LINE_CROSSES = [
  "always",
  "flag",
  "correct",
  "off",
] as const;

export type LineCross = (typeof NONOGRAM_LINE_CROSSES)[number];

const binairo = z.object({
  showErrors: flag(false),
  firstValue: z.literal(BINAIRO_FIRST_VALUES).catch(1),
});

const sudoku = z.object({
  showErrors: flag(false),
  lockDigit: flag(false),
  highlightSelection: flag(true),
  cleanNotes: flag(true),
});

const nonogram = z.object({
  showErrors: flag(false),
  strikePlacedRuns: flag(true),
  lineCross: z.literal(NONOGRAM_LINE_CROSSES).catch("always"),
  straightDrag: flag(false),
});

const queens = z.object({
  showErrors: flag(false),
  highlightRegion: flag(true),
  fadeQueenLines: flag(true),
  autoCross: flag(false),
});

const crossword = z.object({
  showErrors: flag(false),
  skipFilled: flag(true),
});

const minesweeper = z.object({
  questionMarks: flag(false),
});

const games = z.object({
  sudoku: sudoku.catch(sudoku.parse({})),
  binairo: binairo.catch(binairo.parse({})),
  nonogram: nonogram.catch(nonogram.parse({})),
  queens: queens.catch(queens.parse({})),
  crossword: crossword.catch(crossword.parse({})),
  minesweeper: minesweeper.catch(minesweeper.parse({})),
});

const base = z.object({
  showClock: flag(true),
  endAnimation: flag(true),
  mistakeLimit: flag(false),
  games: games.catch(games.parse({})),
});

const schema = base.catch(base.parse({}));

export type Settings = z.infer<typeof schema>;
export type SettingsGame = keyof Settings["games"];

export function settingsGames(): readonly SettingsGame[] {
  return DAY_GAMES.filter((game): game is Extract<Game, SettingsGame> =>
    Object.hasOwn(games.shape, game),
  );
}

const DEFAULTS: Settings = schema.parse(undefined);

export function settingsFrom(value: unknown): Settings {
  return schema.parse(value);
}

function parse(raw: string | null): Settings {
  return schema.parse(
    raw === null
      ? undefined
      : safely<unknown>(() => JSON.parse(raw), undefined),
  );
}

function storedSettings(): string | null {
  return platform().storage.open()?.getItem(STORAGE_KEY) ?? null;
}

let cache: { readonly raw: string | null; readonly settings: Settings } | null =
  null;

export function readSettings(): Settings {
  const raw = safely(storedSettings, null);
  if (cache?.raw !== raw) {
    cache = { raw, settings: parse(raw) };
  }
  return cache.settings;
}

export function hasStoredSettings(): boolean {
  return safely(storedSettings, null) !== null;
}

const listeners = new Set<() => void>();

export function subscribeInTab(onChange: () => void): () => void {
  listeners.add(onChange);
  return () => {
    listeners.delete(onChange);
  };
}

export function writeSettings(next: Settings): void {
  safely(() => {
    platform().storage.open()?.setItem(STORAGE_KEY, JSON.stringify(next));
  }, undefined);
  for (const listener of listeners) {
    listener();
  }
}

function subscribeToSettings(onChange: () => void): () => void {
  const leave = subscribeInTab(onChange);
  const leaveStorage = platform().storage.onExternalChange(onChange);
  return () => {
    leave();
    leaveStorage();
  };
}

export function useSettings(): Settings {
  return useSyncExternalStore(
    subscribeToSettings,
    readSettings,
    () => DEFAULTS,
  );
}
