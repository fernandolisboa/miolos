import { dailySudokuResponseSchema } from "@miolos/core";
import { beforeEach, describe, expect, it } from "vitest";

import { installPlatform, platform } from "../src/platform";
import { mistakeRecord, withMistakes } from "../src/play/mistakes";
import {
  readPlayRecord,
  recordHeader,
  writePlayRecord,
} from "../src/play/play-record";
import { solutionDigits } from "../src/sudoku/engine";
import { noteDigits } from "../src/sudoku/notes";
import {
  initSudokuPlayState,
  sudokuMistakes,
  sudokuPlayReducer,
} from "../src/sudoku/state";
import { memoryStore } from "./memory-store";

const DATE = "2026-12-24";
const GIVENS =
  "530070000600195000098000060800060003400803001700020006060000280000419005000080079";
const DAILY = dailySudokuResponseSchema.parse({
  game: "sudoku",
  date: DATE,
  givens: [...GIVENS].map(Number),
  tier: 1,
});

const reduce = withMistakes(
  sudokuPlayReducer,
  sudokuMistakes(solutionDigits(DAILY.givens), DAILY.givens),
  true,
);

const { entries, store } = memoryStore();

beforeEach(() => {
  entries.clear();
  installPlatform({
    ...platform(),
    storage: { open: () => store, onExternalChange: () => () => {} },
  });
});

const nulls = (count: number) => Array(count).fill("null").join(",");
const zeros = (count: number) => Array(count).fill("0").join(",");

describe("an open Sudoku day on a platform with no DOM", () => {
  it("T-PLAY-S127: digits, notes and a mistake are stored under the key and JSON the web already holds, and read back", () => {
    const board = (
      [
        { type: "restore", record: undefined, now: 0 },
        { type: "resume", now: 1_000 },
        { type: "select", index: 2 },
        { type: "enter-digit", digit: 4, cleanNotes: true },
        { type: "select", index: 3 },
        { type: "enter-digit", digit: 2, cleanNotes: true },
        { type: "select", index: 5 },
        { type: "toggle-note", digit: 1 },
        { type: "toggle-note", digit: 8 },
        { type: "pause", now: 63_000 },
      ] as const
    ).reduce(reduce, initSudokuPlayState(DAILY));

    writePlayRecord({
      ...recordHeader(board, 63_000, false, board.hint.used),
      game: "sudoku",
      entries: [...board.entries],
      notes: [...board.notes],
      mistakes: mistakeRecord(board, false),
    });

    expect([...entries]).toEqual([
      [
        "miolos:play:sudoku:2026-12-24",
        `{"v":1,"date":"2026-12-24","elapsedMs":62000,"hintsUsed":0,"concluded":false,"pendingSync":false,"syncOutcome":"pending","game":"sudoku","entries":[null,null,4,2,${nulls(77)}],"notes":[0,0,0,0,0,129,${zeros(75)}],"mistakes":[3]}`,
      ],
    ]);

    const restored = reduce(initSudokuPlayState(DAILY), {
      type: "restore",
      record: readPlayRecord("sudoku", DATE),
      now: 90_000,
    });

    expect(restored.entries).toEqual(board.entries);
    expect(noteDigits(restored.notes[5] ?? 0)).toEqual([1, 8]);
    expect(restored.mistakes.cells).toEqual([3]);
    expect(restored.timer).toEqual({
      accumulatedMs: 62_000,
      runningSince: null,
    });
  });
});
