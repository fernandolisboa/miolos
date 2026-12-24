import { dailyCrosswordResponseSchema } from "@miolos/core";
import { beforeEach, describe, expect, it } from "vitest";

import {
  CROSSWORD_MISTAKES,
  crosswordPlayReducer,
  initCrosswordPlayState,
  type CrosswordPlayState,
} from "../src/crossword/state";
import { buildCrosswordRecord } from "../src/crossword/use-crossword-play";
import { withMistakes } from "../src/play/mistakes";
import { readPlayRecord, writePlayRecord } from "../src/play/play-record";
import { installMemoryStorage, memoryStore } from "./memory-store";

const DATE = "2026-12-24";
const ROWS = [
  "cabelos",
  "a#####a",
  "d#####u",
  "e#####d",
  "i#####a",
  "r#####d",
  "atuante",
];
const LETTERS = [...ROWS.join("")].map((cell) => (cell === "#" ? null : cell));
const DAILY = dailyCrosswordResponseSchema.parse({
  game: "crossword",
  date: DATE,
  grid: ROWS.map((_row, row) => LETTERS.slice(row * 7, row * 7 + 7)),
  clues: [
    { number: 1, direction: "across", row: 0, col: 0, length: 7, clue: "a" },
    { number: 1, direction: "down", row: 0, col: 0, length: 7, clue: "b" },
    { number: 2, direction: "down", row: 0, col: 6, length: 7, clue: "c" },
    { number: 3, direction: "across", row: 6, col: 0, length: 7, clue: "d" },
  ],
});

const reduce = withMistakes(crosswordPlayReducer, CROSSWORD_MISTAKES, true);
const memory = memoryStore();

beforeEach(() => {
  installMemoryStorage(memory);
});

const played = () =>
  (
    [
      { type: "restore", record: undefined, now: 0 },
      { type: "resume", now: 1_000 },
      { type: "select", index: 0 },
      { type: "type-letter", letter: "c", skipFilled: true },
      { type: "use-hint" },
      { type: "type-letter", letter: "x", skipFilled: true },
      { type: "pause", now: 63_000 },
    ] as const
  ).reduce(reduce, initCrosswordPlayState(DAILY));

const restored = () =>
  reduce(initCrosswordPlayState(DAILY), {
    type: "restore",
    record: readPlayRecord("crossword", DATE),
    now: 90_000,
  });

const solved = (state: CrosswordPlayState) =>
  LETTERS.reduce(
    (board, letter, index) =>
      letter === null
        ? board
        : reduce(reduce(board, { type: "select", index }), {
            type: "type-letter",
            letter,
            skipFilled: false,
          }),
    state,
  );

describe("a Cruzadinha day on a platform with no DOM", () => {
  it("T-PLAY-S711: an open 7×7 day's letters, hint and mistake are stored under the key and JSON the web already holds, and read back", () => {
    const board = played();
    writePlayRecord(buildCrosswordRecord(board, 63_000, false));

    expect([...memory.entries]).toEqual([
      [
        "miolos:play:crossword:2026-12-24",
        `{"v":1,"date":"2026-12-24","elapsedMs":62000,"hintsUsed":1,"concluded":false,"pendingSync":false,"syncOutcome":"pending","game":"crossword","entries":["c","x",null,null,null,null,"s",${Array(42).fill("null").join(",")}],"mistakes":[1]}`,
      ],
    ]);
    expect(restored().entries).toEqual(board.entries);
    expect(restored().mistakes.cells).toEqual([1]);
    expect(restored().hint.used).toBe(1);
    expect(restored().timer).toEqual({
      accumulatedMs: 62_000,
      runningSince: null,
    });
  });

  it("T-PLAY-S711a: a solved day is stored with its grid, waiting to sync, and read back as solved", () => {
    writePlayRecord(buildCrosswordRecord(solved(played()), 63_000, true));

    const cells = JSON.stringify(LETTERS);
    expect([...memory.entries]).toEqual([
      [
        "miolos:play:crossword:2026-12-24",
        `{"v":1,"date":"2026-12-24","elapsedMs":62000,"hintsUsed":1,"concluded":true,"pendingSync":true,"syncOutcome":"pending","game":"crossword","entries":${cells},"grid":${cells}}`,
      ],
    ]);
    expect(restored().status).toBe("solved");
  });
});
