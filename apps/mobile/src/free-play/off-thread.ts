import { generateBinairo } from "@miolos/games/binairo";
import { generateColoredNonogram } from "@miolos/games/colored-nonogram";
import { generateCrossword } from "@miolos/games/crossword";
import { generateNonogram } from "@miolos/games/nonogram";
import { generateQueens } from "@miolos/games/queens";
import {
  SUDOKU_MAX_GENERATION_ATTEMPTS,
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

export function generateCrosswordOffThread(
  ...args: Parameters<typeof generateCrossword>
) {
  return runOnRuntimeAsync(
    worker(0),
    (...input: typeof args) => {
      "worklet";
      return generateCrossword(...input);
    },
    ...args,
  );
}

export function generateNonogramOffThread(
  ...args: Parameters<typeof generateNonogram>
) {
  return runOnRuntimeAsync(
    worker(0),
    (...input: typeof args) => {
      "worklet";
      return generateNonogram(...input);
    },
    ...args,
  );
}

export function generateColoredNonogramOffThread(
  ...args: Parameters<typeof generateColoredNonogram>
) {
  return runOnRuntimeAsync(
    worker(0),
    (...input: typeof args) => {
      "worklet";
      return generateColoredNonogram(...input);
    },
    ...args,
  );
}

export function generateQueensOffThread(
  options: Parameters<typeof generateQueens>[0],
) {
  return runOnRuntimeAsync(
    worker(0),
    (input: typeof options) => {
      "worklet";
      return generateQueens(input);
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

type Turn = ReturnType<typeof sudokuTurn>;

const running: Turn[] = [];
let latestSudoku = 0;

export function stopSudokuOffThread(): void {
  latestSudoku++;
}

// see ADR-0174
export async function generateSudokuOffThread({
  seeds,
  weekday,
  variant,
}: Parameters<typeof generateFreeSudoku>[0]) {
  const request = ++latestSudoku;
  const first = seeds[0]!;
  const maxTurns = Math.ceil(
    (seeds.length * SUDOKU_MAX_GENERATION_ATTEMPTS) / ATTEMPTS_PER_TURN,
  );
  let turns = 0;

  const search = async (lane: number): Turn => {
    await running[lane]?.catch(() => null);
    while (request === latestSudoku && turns < maxTurns) {
      running[lane] = sudokuTurn(lane, {
        seed: first + turns++,
        weekday,
        variant,
        maxAttempts: ATTEMPTS_PER_TURN,
      });
      const puzzle = await running[lane];
      if (puzzle !== null) {
        return puzzle;
      }
    }
    return null;
  };

  const winner = new Promise<Awaited<Turn>>((resolve, reject) => {
    const lanes = Array.from({ length: LANES }, async (_unused, lane) => {
      const puzzle = await search(lane);
      if (puzzle !== null) {
        resolve(puzzle);
      }
    });
    Promise.all(lanes).then(() => {
      resolve(null);
    }, reject);
  });

  try {
    const puzzle = await winner;
    if (puzzle === null) {
      throw new SudokuGenerationError(
        first,
        sudokuCriteriaForWeekday(weekday),
        turns * ATTEMPTS_PER_TURN,
      );
    }
    return puzzle;
  } finally {
    if (request === latestSudoku) {
      stopSudokuOffThread();
    }
  }
}
