import { platform } from "@miolos/play/platform";
import { readDayState } from "@miolos/play/play/day-state";
import {
  playRecordKey,
  writePlayRecord,
  type PlayRecord,
} from "@miolos/play/play/play-record";

import { summarise, type Summary } from "./perf";

const DATE = "2000-01-01";

const header = {
  v: 1,
  date: DATE,
  elapsedMs: 300_000,
  hintsUsed: 0,
  concluded: false,
  pendingSync: false,
  syncOutcome: "pending",
} as const;

const full = <T>(length: number, value: T): T[] =>
  Array.from({ length }, () => value);

const RECORDS: readonly PlayRecord[] = [
  {
    ...header,
    game: "termo",
    guesses: full(5, {
      guess: "canoa",
      tiles: ["absent", "absent", "present", "absent", "absent"],
    }),
  },
  { ...header, game: "sudoku", entries: full(81, 5), notes: full(81, 511) },
  { ...header, game: "nonogram", size: 15, entries: full(225, 1) },
  { ...header, game: "binairo", entries: full(64, 1) },
  { ...header, game: "crossword", entries: full(49, "a") },
  { ...header, game: "queens", size: 9, entries: full(81, 0) },
  { ...header, game: "minesweeper", entries: full(160, 1) },
];

// What Hoje does each second under a game, with all seven games started.
export function dayReadCost(): Summary {
  for (const record of RECORDS) {
    writePlayRecord(record);
  }
  const samples = full(100, 0).map(() => {
    const at = performance.now();
    readDayState(DATE);
    return performance.now() - at;
  });
  for (const { game } of RECORDS) {
    platform().storage.open()?.removeItem(playRecordKey(game, DATE));
  }
  return summarise(samples);
}
