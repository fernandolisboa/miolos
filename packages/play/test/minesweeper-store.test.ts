import { beforeEach, describe, expect, it } from "vitest";

import {
  readBestTime,
  readCustomSize,
  saveBestTime,
  saveCustomSize,
} from "../src/free-play/minesweeper-store";
import { installPlatform, platform, type KeyValueStore } from "../src/platform";
import { installMemoryStorage, memoryStore } from "./memory-store";

const SIZE = { rows: 12, columns: 20, mines: 30 };
const memory = memoryStore();

beforeEach(() => {
  installMemoryStorage(memory);
});

describe("Campo Minado's best times and custom size on a platform with no DOM", () => {
  it("T-PLAY-S490: both are stored under the key and JSON the web already holds, and read back", () => {
    saveBestTime("beginner", 41);
    saveCustomSize(SIZE);

    expect([...memory.entries]).toEqual([
      [
        "miolos-minesweeper",
        '{"best":{"beginner":41},"custom":{"rows":12,"columns":20,"mines":30}}',
      ],
    ]);
    expect(readBestTime("beginner")).toBe(41);
    expect(readCustomSize()).toEqual(SIZE);
  });

  it.each<[string, () => KeyValueStore | undefined]>([
    ["there is no store", () => undefined],
    [
      "opening the store throws",
      () => {
        throw new Error("denied");
      },
    ],
  ])(
    "T-PLAY-S490a: when %s, reads give defaults and saves do not throw",
    (_name, open) => {
      installPlatform({
        ...platform(),
        storage: { ...platform().storage, open },
      });

      expect(() => {
        saveBestTime("beginner", 41);
        saveCustomSize(SIZE);
      }).not.toThrow();
      expect(readBestTime("beginner")).toBeNull();
      expect(readCustomSize()).toEqual({ rows: 9, columns: 9, mines: 10 });
    },
  );
});
