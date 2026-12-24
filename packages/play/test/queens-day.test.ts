import { dailyQueensResponseSchema } from "@miolos/core";
import { beforeEach, describe, expect, it } from "vitest";

import { installPlatform, platform } from "../src/platform";
import { withMistakes } from "../src/play/mistakes";
import { readPlayRecord, writePlayRecord } from "../src/play/play-record";
import {
  autoCrossingReducer,
  initQueensPlayState,
  QUEENS_MISTAKES,
} from "../src/queens/state";
import { buildQueensRecord } from "../src/queens/use-queens-play";
import { memoryStore } from "./memory-store";

const DATE = "2026-12-24";
const REGIONS = "0000122000222203000220000040000000050000000006000";
const DAILY = dailyQueensResponseSchema.parse({
  game: "queens",
  date: DATE,
  size: 7,
  regions: [...REGIONS].map(Number),
});

const ENTRIES =
  "[0,0,0,0,1,0,0,null,null,null,0,0,0,0,0,0,0,0,0,0,1,null,null,null,null,0,0,0,null,null,null,null,0,null,0,null,null,null,null,0,null,0,0,null,null,null,0,null,0]";
const AUTO_CROSSED = [
  '{"cell":0,"by":[4]},{"cell":1,"by":[4]},{"cell":2,"by":[4]},{"cell":3,"by":[4]}',
  '{"cell":5,"by":[4,20]},{"cell":6,"by":[4,20]},{"cell":10,"by":[4,20]},{"cell":11,"by":[4,20]},{"cell":12,"by":[4,20]},{"cell":18,"by":[4,20]}',
  '{"cell":25,"by":[4]},{"cell":32,"by":[4]},{"cell":39,"by":[4]},{"cell":46,"by":[4]}',
  '{"cell":13,"by":[20]},{"cell":14,"by":[20]},{"cell":15,"by":[20]},{"cell":16,"by":[20]},{"cell":17,"by":[20]},{"cell":19,"by":[20]},{"cell":26,"by":[20]},{"cell":27,"by":[20]},{"cell":34,"by":[20]},{"cell":41,"by":[20]},{"cell":48,"by":[20]}',
].join(",");

const reduce = withMistakes(autoCrossingReducer, QUEENS_MISTAKES, true);

const { entries, store } = memoryStore();

beforeEach(() => {
  entries.clear();
  installPlatform({
    ...platform(),
    storage: { open: () => store, onExternalChange: () => () => {} },
  });
});

describe("an open Rainhas day on a platform with no DOM", () => {
  it("T-PLAY-S308: two queens, their automatic ✕, a hand-made ✕ and a mistake are stored under the key and JSON the web already holds, and read back", () => {
    const board = (
      [
        { type: "restore", record: undefined, now: 0 },
        { type: "resume", now: 1_000 },
        { type: "tap", index: 4, press: "right" },
        { type: "tap", index: 20, press: "right" },
        { type: "tap", index: 42, press: "tap" },
        { type: "pause", now: 63_000 },
      ] as const
    ).reduce(reduce, initQueensPlayState(DAILY));

    writePlayRecord(buildQueensRecord(board, 63_000, false));

    expect([...entries]).toEqual([
      [
        "miolos:play:queens:2026-12-24",
        `{"v":1,"date":"2026-12-24","elapsedMs":62000,"hintsUsed":0,"concluded":false,"pendingSync":false,"syncOutcome":"pending","game":"queens","size":7,"entries":${ENTRIES},"autoCrossed":[${AUTO_CROSSED}],"mistakes":[20]}`,
      ],
    ]);

    const restored = reduce(initQueensPlayState(DAILY), {
      type: "restore",
      record: readPlayRecord("queens", DATE),
      now: 90_000,
    });

    expect(restored.entries).toEqual(board.entries);
    expect(restored.autoCrossed).toEqual(board.autoCrossed);
    expect(restored.mistakes.cells).toEqual([20]);
    expect(restored.timer).toEqual({
      accumulatedMs: 62_000,
      runningSince: null,
    });
  });
});
