import { generateBinairo } from "@miolos/games/binairo";
import {
  SudokuGenerationError,
  sudokuCriteriaForWeekday,
} from "@miolos/games/sudoku";
import { generateSudokuVariant } from "@miolos/games/sudoku-variants";
import type { generateFreeSudoku } from "@miolos/play/free-play/generate-sudoku";
import {
  createWorkletRuntime,
  runOnRuntimeAsync,
  type WorkletRuntime,
} from "react-native-worklets";

const LANES = 3;
const ATTEMPTS_PER_TURN = 8;
const MAX_TURNS = 450;

const runtimes: WorkletRuntime[] = [];

function worker(lane: number): WorkletRuntime {
  return (runtimes[lane] ??= createWorkletRuntime({
    name: `miolos-generate-${lane}`,
    enableEventLoop: false,
  }));
}

export function generateBinairoOffThread(
  options: Parameters<typeof generateBinairo>[0],
) {
  return runOnRuntimeAsync(
    worker(0),
    (input: typeof options) => {
      "worklet";
      return generateBinairo(input);
    },
    options,
  );
}

function sudokuTurn(
  lane: number,
  options: Parameters<typeof generateSudokuVariant>[0],
) {
  return runOnRuntimeAsync(
    worker(lane),
    (input: typeof options) => {
      "worklet";
      try {
        return generateSudokuVariant(input);
      } catch (error) {
        if (error instanceof SudokuGenerationError) {
          return null;
        }
        throw error;
      }
    },
    options,
  );
}

let latestSudoku = 0;

export function generateSudokuOffThread({
  seeds,
  weekday,
  variant,
}: Parameters<typeof generateFreeSudoku>[0]) {
  const request = ++latestSudoku;
  const first = seeds[0]!;
  let turns = 0;
  let settled = false;

  return new Promise<ReturnType<typeof generateFreeSudoku>>(
    (resolve, reject) => {
      const run = async (lane: number) => {
        while (!settled && request === latestSudoku && turns < MAX_TURNS) {
          const puzzle = await sudokuTurn(lane, {
            seed: first + turns++,
            weekday,
            variant,
            maxAttempts: ATTEMPTS_PER_TURN,
          });
          if (puzzle !== null) {
            settled = true;
            resolve(puzzle);
          }
        }
      };
      Promise.all(
        Array.from({ length: LANES }, (_unused, lane) => run(lane)),
      ).then(
        () => {
          reject(
            new SudokuGenerationError(
              first,
              sudokuCriteriaForWeekday(weekday),
              turns * ATTEMPTS_PER_TURN,
            ),
          );
        },
        (error: Error) => {
          settled = true;
          reject(error);
        },
      );
    },
  );
}
