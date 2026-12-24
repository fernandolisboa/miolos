import {
  SudokuGenerationError,
  sudokuCriteriaForWeekday,
} from "@miolos/games/sudoku";
import { generateSudokuVariant } from "@miolos/games/sudoku-variants";
import { runOnRuntimeAsync } from "react-native-worklets";

import {
  generateBinairoOffThread,
  generateSudokuOffThread,
} from "../src/free-play/off-thread";

const mockLanes: object[] = [];
const mockTurns: { readonly lane: number; readonly finish: () => void }[] = [];

jest.mock("@miolos/games/sudoku-variants", () => ({
  generateSudokuVariant: jest.fn(),
}));

jest.mock("react-native-worklets", () => ({
  createWorkletRuntime: jest.fn(() => {
    const lane = {};
    mockLanes.push(lane);
    return lane;
  }),
  runOnRuntimeAsync: jest.fn(
    (lane: object, worklet: (input: unknown) => unknown, input: unknown) =>
      new Promise((resolve, reject) => {
        const finish = () => {
          try {
            resolve(worklet(input));
          } catch (error) {
            // The real bridge rebuilds an error as a plain Error.
            reject(new Error((error as Error).message));
          }
        };
        mockTurns.push({ lane: mockLanes.indexOf(lane), finish });
      }),
  ),
}));

const engine = jest.mocked(generateSudokuVariant);
const HARD = { weekday: 7, variant: "diagonal" } as const;

const settled = () => new Promise((resolve) => setImmediate(resolve));

const finish = async (...turns: readonly number[]) => {
  for (const turn of turns) {
    mockTurns[turn]!.finish();
  }
  await settled();
};

const seedsTried = () => engine.mock.calls.map(([{ seed }]) => seed);

beforeEach(() => {
  mockTurns.length = 0;
  engine.mockReset();
  engine.mockImplementation(({ seed, weekday, maxAttempts }) => {
    if (seed % 10 === 5) {
      return { seed } as ReturnType<typeof generateSudokuVariant>;
    }
    throw new SudokuGenerationError(
      seed,
      sudokuCriteriaForWeekday(weekday),
      maxAttempts!,
    );
  });
});

test("T-MOB-S627: a turn without a puzzle moves its lane to the next seed", async () => {
  const puzzle = generateSudokuOffThread({ seeds: [100, 7, 8], ...HARD });
  expect(mockTurns.map(({ lane }) => lane)).toEqual([0, 1, 2]);

  await finish(1);
  await finish(0);
  await finish(2);

  expect(mockTurns.map(({ lane }) => lane)).toEqual([0, 1, 2, 1, 0, 2]);
  await finish(3, 4, 5);
  expect(await puzzle).toEqual({ seed: 105 });
  expect(seedsTried()).toEqual([101, 100, 102, 103, 104, 105]);
  expect(engine).toHaveBeenLastCalledWith({
    seed: 105,
    ...HARD,
    maxAttempts: 8,
  });
});

test("T-MOB-S627a: the first lane with a puzzle wins, and the others stop after their turn", async () => {
  const puzzle = generateSudokuOffThread({ seeds: [104], ...HARD });

  await finish(1);
  expect(await puzzle).toEqual({ seed: 105 });

  await finish(0, 2);
  expect(mockTurns).toHaveLength(3);
});

test("T-MOB-S627b: a newer request stops the older one after its running turns", async () => {
  const older = generateSudokuOffThread({ seeds: [100], ...HARD });
  const gaveUp = expect(older).rejects.toThrow(SudokuGenerationError);
  const newer = generateSudokuOffThread({ seeds: [204], ...HARD });

  await finish(0, 1, 2);
  expect(mockTurns).toHaveLength(6);
  await gaveUp;

  await finish(4);
  expect(await newer).toEqual({ seed: 205 });
});

test("T-MOB-S627c: any other error rejects and stops every lane", async () => {
  engine.mockImplementation(() => {
    throw new RangeError("a bug");
  });
  const broken = expect(
    generateSudokuOffThread({ seeds: [100], ...HARD }),
  ).rejects.toThrow("a bug");

  await finish(0);
  await broken;
  await finish(1, 2);

  expect(mockTurns).toHaveLength(3);
});

test("T-MOB-S627d: it gives up after as many attempts as the site makes", async () => {
  const puzzle = generateSudokuOffThread({ seeds: [100], ...HARD });
  engine.mockImplementation(({ seed }) => {
    throw new SudokuGenerationError(seed, sudokuCriteriaForWeekday(7), 8);
  });
  const gaveUp = expect(puzzle).rejects.toMatchObject({
    name: "SudokuGenerationError",
    seed: 100,
    attempts: 3 * 1200,
  });

  for (let turn = 0; turn < mockTurns.length; turn++) {
    await finish(turn);
  }

  await gaveUp;
  expect(new Set(seedsTried()).size).toBe(450);
});

test("T-MOB-S627e: the lanes start once, and Binairo uses the first", () => {
  void generateBinairoOffThread({ seed: 479, weekday: 7 });

  expect(mockLanes).toHaveLength(3);
  expect(jest.mocked(runOnRuntimeAsync).mock.lastCall![0]).toBe(mockLanes[0]);
});
