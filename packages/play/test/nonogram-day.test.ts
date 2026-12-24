import { dailyNonogramResponseSchema } from "@miolos/core";
import { beforeEach, describe, expect, it } from "vitest";

import { initNonogramPlayState, nonogramReducers } from "../src/nonogram/state";
import { buildNonogramRecord } from "../src/nonogram/use-nonogram-play";
import { installPlatform, platform } from "../src/platform";
import { SOLUTION_MISTAKES, withMistakes } from "../src/play/mistakes";
import { readPlayRecord, writePlayRecord } from "../src/play/play-record";
import { memoryStore } from "./memory-store";

const DATE = "2026-12-24";
const DAILY = dailyNonogramResponseSchema.parse({
  game: "nonogram",
  date: DATE,
  size: 5,
  clues: {
    size: 5,
    rows: [[1, 1], [5], [5], [3], [1]],
    cols: [[2], [4], [4], [4], [2]],
  },
});

const reduce = withMistakes(nonogramReducers.always, SOLUTION_MISTAKES, true);

const { entries, store } = memoryStore();

beforeEach(() => {
  entries.clear();
  installPlatform({
    ...platform(),
    storage: { open: () => store, onExternalChange: () => () => {} },
  });
});

const nulls = (count: number) => Array(count).fill("null").join(",");

describe("an open Nonogram day on a platform with no DOM", () => {
  it("T-PLAY-S288: a fill, a ✕, a line crossed by its clue and a mistake are stored under the key and JSON the web already holds, and read back", () => {
    const board = (
      [
        { type: "restore", record: undefined, now: 0 },
        { type: "resume", now: 1_000 },
        { type: "mark-cell", index: 5, press: "left" },
        { type: "mark-cell", index: 0, press: "right" },
        { type: "mark-cell", index: 20, press: "left" },
        { type: "pause", now: 63_000 },
      ] as const
    ).reduce(reduce, initNonogramPlayState(DAILY));

    expect([...board.autoCrossed.keys()]).toEqual([21, 22, 23, 24]);

    writePlayRecord(buildNonogramRecord(board, 63_000, false));

    expect([...entries]).toEqual([
      [
        "miolos:play:nonogram:2026-12-24",
        `{"v":1,"date":"2026-12-24","elapsedMs":62000,"hintsUsed":0,"concluded":false,"pendingSync":false,"syncOutcome":"pending","game":"nonogram","size":5,"entries":[0,${nulls(4)},1,${nulls(14)},1,0,0,0,0],"mistakes":[20]}`,
      ],
    ]);

    const restored = reduce(initNonogramPlayState(DAILY), {
      type: "restore",
      record: readPlayRecord("nonogram", DATE),
      now: 90_000,
    });

    expect(restored.entries).toEqual(board.entries);
    expect(restored.mistakes.cells).toEqual([20]);
    expect(restored.timer).toEqual({
      accumulatedMs: 62_000,
      runningSince: null,
    });
  });
});
