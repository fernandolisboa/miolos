import { evaluateGuess } from "@miolos/games/termo";
import { beforeEach, describe, expect, it } from "vitest";

import { readPlayRecord, writePlayRecord } from "../src/play/play-record";
import { initTermoPlayState, termoPlayReducer } from "../src/termo/state";
import type { TermoPlayAction, TermoPlayState } from "../src/termo/types";
import { buildTermoRecord } from "../src/termo/use-termo-play";
import { installMemoryStorage, memoryStore } from "./memory-store";

const DATE = "2026-12-24";
const ANSWER = "praga";
const MISSES = ["abaco", "banho", "cerca", "dorme", "festa", "gente"] as const;

const ROWS = [
  '{"guess":"abaco","tiles":["present","absent","correct","absent","absent"]}',
  '{"guess":"banho","tiles":["absent","present","absent","absent","absent"]}',
  '{"guess":"cerca","tiles":["absent","absent","present","absent","correct"]}',
  '{"guess":"dorme","tiles":["absent","absent","present","absent","absent"]}',
  '{"guess":"festa","tiles":["absent","absent","absent","absent","correct"]}',
  '{"guess":"gente","tiles":["present","absent","absent","absent","absent"]}',
];

const record = (closing: string, rows: readonly string[], tail = "") =>
  `{"v":1,"date":"2026-12-24","elapsedMs":62000,"hintsUsed":0,${closing},"game":"termo","guesses":[${rows.join(",")}]${tail}}`;

const memory = memoryStore();

beforeEach(() => {
  installMemoryStorage(memory);
});

const typed = (word: string): readonly TermoPlayAction[] =>
  [...word].map((letter) => ({ type: "type", letter }));

const turn = (guess: string, last: boolean): readonly TermoPlayAction[] => [
  ...typed(guess),
  { type: "submit" },
  {
    type: "judged",
    guess,
    tiles: evaluateGuess(guess, ANSWER),
    status: last ? "lost" : "playing",
    answer: last ? ANSWER : undefined,
  },
];

const played = (guesses: readonly string[], tail: readonly TermoPlayAction[]) =>
  (
    [
      { type: "restore", record: undefined, now: 0 },
      { type: "resume", now: 1_000 },
      ...guesses.flatMap((guess, row) =>
        turn(guess, row === MISSES.length - 1),
      ),
      ...tail,
      { type: "pause", now: 63_000 },
    ] satisfies readonly TermoPlayAction[]
  ).reduce<TermoPlayState>(termoPlayReducer, initTermoPlayState(DATE));

const restored = () =>
  termoPlayReducer(initTermoPlayState(DATE), {
    type: "restore",
    record: readPlayRecord("termo", DATE),
    now: 90_000,
  });

describe("a Termo day on a platform with no DOM", () => {
  it("T-PLAY-S751: judged rows are stored under the key and JSON the web already holds, without the word being typed or awaiting its verdict, and read back", () => {
    const board = played(MISSES.slice(0, 2), [
      ...typed("cerca"),
      { type: "submit" },
    ]);
    expect(board.pending).toBe("cerca");
    writePlayRecord(buildTermoRecord(board, 63_000, false));

    expect([...memory.entries]).toEqual([
      [
        "miolos:play:termo:2026-12-24",
        record(
          '"concluded":false,"pendingSync":false,"syncOutcome":"pending"',
          ROWS.slice(0, 2),
        ),
      ],
    ]);
    expect(restored().guesses).toEqual(board.guesses);
    expect(restored().status).toBe("playing");
    expect(restored().pending).toBeNull();
    expect(restored().timer).toEqual({
      accumulatedMs: 62_000,
      runningSince: null,
    });
  });

  it("T-PLAY-S751a: a lost day is stored with its answer and outcome, and read back", () => {
    const lost = played(MISSES, []);
    writePlayRecord(buildTermoRecord(lost, 63_000, true));

    expect([...memory.entries]).toEqual([
      [
        "miolos:play:termo:2026-12-24",
        record(
          '"concluded":true,"pendingSync":true,"syncOutcome":"pending"',
          ROWS,
          ',"answer":"praga","outcome":"lost"',
        ),
      ],
    ]);
    expect(restored().guesses).toEqual(lost.guesses);
    expect(restored().status).toBe("lost");
    expect(restored().answer).toBe(ANSWER);
  });
});
