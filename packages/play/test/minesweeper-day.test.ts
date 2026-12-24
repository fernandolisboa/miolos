import { dailyMinesweeperResponseSchema } from "@miolos/core";
import { beforeEach, describe, expect, it } from "vitest";

import {
  buildMinesweeperRecord,
  initMinesweeperDaily,
  minesweeperDailyReducer,
} from "../src/minesweeper/daily-state";
import { readPlayRecord, writePlayRecord } from "../src/play/play-record";
import { installMemoryStorage, memoryStore } from "./memory-store";

const DATE = "2026-12-24";
const MINES = [
  "0001001000",
  "0001000000",
  "0000100000",
  "0100000000",
  "1101001000",
  "0000000000",
  "0001000000",
  "0001000000",
  "1001000001",
  "1000000000",
  "0000100100",
  "0110000001",
  "0000001000",
  "0010000100",
  "0010001000",
  "0001001000",
].join("");
const DAILY = dailyMinesweeperResponseSchema.parse({
  game: "minesweeper",
  date: DATE,
  rows: 16,
  columns: 10,
  mines: [...MINES].map(Number),
  start: 85,
});

const PLAYED = [
  "0010000111",
  "0002011111",
  "0000311111",
  "0000011111",
  "0000000111",
  "0000111111",
  "0000111111",
  "0000111111",
  "0000111110",
  "0000111110",
  ...Array<string>(6).fill("0000000000"),
].join("");

const record = (closing: string, tail = "") =>
  `{"v":1,"date":"2026-12-24","elapsedMs":62000,"hintsUsed":0,${closing},"game":"minesweeper","entries":[${[...PLAYED].join(",")}]${tail}}`;

const memory = memoryStore();

beforeEach(() => {
  installMemoryStorage(memory);
});

const played = () =>
  (
    [
      { type: "restore", record: undefined, now: 0 },
      { type: "resume", now: 1_000 },
      { type: "activate", index: 2, now: 2_000 },
      { type: "mark", index: 13, questionMarks: true },
      { type: "mark", index: 24, questionMarks: true },
      { type: "mark", index: 24, questionMarks: true },
      { type: "pause", now: 63_000 },
    ] as const
  ).reduce(minesweeperDailyReducer, initMinesweeperDaily(DAILY));

const restored = () =>
  minesweeperDailyReducer(initMinesweeperDaily(DAILY), {
    type: "restore",
    record: readPlayRecord("minesweeper", DATE),
    now: 90_000,
  });

describe("a Campo Minado day on a platform with no DOM", () => {
  it("T-PLAY-S489: opened cells, a flag and a ? are stored under the key and JSON the web already holds, and read back", () => {
    const board = played();
    writePlayRecord(buildMinesweeperRecord(board, 63_000, false));

    expect([...memory.entries]).toEqual([
      [
        "miolos:play:minesweeper:2026-12-24",
        record('"concluded":false,"pendingSync":false,"syncOutcome":"pending"'),
      ],
    ]);
    expect(restored().game).toEqual(board.game);
    expect(restored().status).toBe("playing");
    expect(restored().timer).toEqual({
      accumulatedMs: 62_000,
      runningSince: null,
    });
  });

  it("T-PLAY-S489a: a mine opened ends the day as lost, stored with the cell that was hit, and read back", () => {
    const lost = minesweeperDailyReducer(played(), {
      type: "activate",
      index: 3,
      now: 63_000,
    });
    writePlayRecord(buildMinesweeperRecord(lost, 63_000, true));

    expect([...memory.entries]).toEqual([
      [
        "miolos:play:minesweeper:2026-12-24",
        record(
          '"concluded":true,"pendingSync":true,"syncOutcome":"pending"',
          ',"hit":3',
        ),
      ],
    ]);
    expect(restored().game).toEqual(lost.game);
    expect(restored().status).toBe("lost");
  });
});
