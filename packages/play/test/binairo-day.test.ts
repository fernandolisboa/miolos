import { beforeEach, describe, expect, it, vi } from "vitest";

import { mergedGrid, playReducer } from "../src/binairo/state";
import {
  installPlatform,
  platform,
  type KeyValueStore,
  type Platform,
} from "../src/platform";
import { readPlayRecord, writePlayRecord } from "../src/play/play-record";
import { flushPendingCompletions } from "../src/play/sync";
import { DATE, freshBoard, solvedBinairoRecord } from "./binairo-day";

const API = "https://api.example.test";
const KEY = "miolos:play:binairo:2026-12-24";
const ENTRIES =
  "[null,0,null,null,0,0,1,0,null,null,1,null,0,null,1,null,null,1,0,null,null,null,null,null,null,null,null,0,1,null,0,null,null,null,0,null,0,0,1,1,1,1,0,1,null,null,null,0,1,null,null,0,null,0,1,null,null,null,null,null,null,null,null,null]";
const GRID =
  "[1,0,1,1,0,0,1,0,0,0,1,1,0,0,1,1,1,1,0,0,1,1,0,0,0,0,1,0,1,1,0,1,0,1,0,1,0,0,1,1,1,1,0,1,0,1,0,0,1,0,1,0,1,0,1,0,0,1,0,0,1,1,0,1]";

const stored = (pendingSync: boolean, syncOutcome: string) =>
  `{"v":1,"date":"2026-12-24","elapsedMs":62000,"hintsUsed":0,"concluded":true,"pendingSync":${String(pendingSync)},"syncOutcome":"${syncOutcome}","game":"binairo","entries":${ENTRIES},"grid":${GRID}}`;

const entries = new Map<string, string>();

const store: KeyValueStore = {
  get length() {
    return entries.size;
  },
  key: (index) => [...entries.keys()][index] ?? null,
  getItem: (key) => entries.get(key) ?? null,
  setItem: (key, value) => {
    entries.set(key, value);
  },
  removeItem: (key) => {
    entries.delete(key);
  },
};

const send = vi.fn<Platform["http"]["send"]>((url) =>
  Promise.resolve({
    ok: true,
    status: 200,
    json: () =>
      Promise.resolve(
        url.endsWith("/session")
          ? { userId: "3f8a1c1e-6a53-4f0e-9d0b-0d6f3c1b2a47", created: true }
          : {
              game: "binairo",
              date: DATE,
              outcome: "won",
              onTime: true,
              recorded: true,
              elapsedMs: 62_000,
              hintsUsed: 0,
            },
      ),
  }),
);

beforeEach(() => {
  entries.clear();
  send.mockClear();
  installPlatform({
    ...platform(),
    storage: { open: () => store, onExternalChange: () => () => {} },
    http: { baseUrl: () => API, send },
  });
});

describe("a Binairo day on a platform with no DOM", () => {
  it("T-PLAY-S3: the solved board is stored under the key and JSON the web already holds", () => {
    writePlayRecord(solvedBinairoRecord());

    expect([...entries]).toEqual([[KEY, stored(true, "pending")]]);
  });

  it("T-PLAY-S4: the completion is posted once and the record settles", async () => {
    const record = solvedBinairoRecord();
    writePlayRecord(record);

    await flushPendingCompletions(record);
    await flushPendingCompletions();

    expect(send.mock.calls).toEqual([
      [`${API}/session`, { method: "POST" }],
      [
        `${API}/completions`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: `{"game":"binairo","date":"2026-12-24","grid":${GRID},"elapsedMs":62000,"hintsUsed":0}`,
        },
      ],
    ]);
    expect([...entries]).toEqual([[KEY, stored(false, "recorded")]]);
  });

  it("T-PLAY-S5: a second read restores the solved board and its time", () => {
    const record = solvedBinairoRecord();
    writePlayRecord(record);

    const board = playReducer(freshBoard(), {
      type: "restore",
      record: readPlayRecord("binairo", DATE),
      now: 90_000,
    });

    expect(board.status).toBe("solved");
    expect(mergedGrid(board)).toEqual(record.grid);
    expect(board.timer).toEqual({ accumulatedMs: 62_000, runningSince: null });
  });
});
