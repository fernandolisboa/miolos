import { createHash } from "node:crypto";

import { describe, expect, it } from "vitest";

import { CLASSIC_GEOMETRY } from "../../src/sudoku/board";
import { generateDailySudoku, type Weekday } from "../../src/sudoku/index";
import { generateSudokuVariant } from "../../src/sudoku-variants/index";

const { units: UNITS, peers: PEERS } = CLASSIC_GEOMETRY;

const WEEKDAYS: readonly Weekday[] = [1, 2, 3, 4, 5, 6, 7];
const SEEDS: readonly number[] = [0, 1];

const sha256 = (value: unknown): string =>
  createHash("sha256").update(JSON.stringify(value)).digest("hex");

describe("the classic Sudoku is byte-identical to its golden hashes", () => {
  it("keeps the classic unit and peer tables", () => {
    expect(sha256({ units: UNITS, peers: PEERS })).toBe(
      "d4482b59fb3ea1987348b56403e204c2aca50805586bf69fc0b1992cb4235bed",
    );
  });

  it("generates the same daily puzzles for two seeds per weekday", () => {
    const puzzles = SEEDS.flatMap((seed) =>
      WEEKDAYS.map((weekday) => generateDailySudoku({ seed, weekday })),
    );
    expect(sha256(puzzles)).toBe(
      "a07034432da2f9c7051217f9b3e3932c09538583f3971495821227aec0355e60",
    );
  }, 50_000);
});

describe("every variant is byte-identical to its golden hash", () => {
  it.each([
    [
      "classic",
      "c9c8c6166b01b94817b452b1f8ea048ecdb449e64c6c49a60ee202aa3c8d3b5e",
    ],
    [
      "diagonal",
      "118f981ecdfb08226179f772894d3d333926c6f21a1c17765a5a350e0e58904f",
    ],
    [
      "irregular",
      "b5bfda7b0a9e63225b4283240477dea2b6db38968d2634748cf68465a762395b",
    ],
  ] as const)(
    "generates the same %s puzzles for four seeds per weekday",
    (variant, golden) => {
      const puzzles = [0, 1, 2, 3].flatMap((seed) =>
        WEEKDAYS.map((weekday) =>
          generateSudokuVariant({ seed, weekday, variant }),
        ),
      );
      expect(sha256(puzzles)).toBe(golden);
    },
    50_000,
  );
});
