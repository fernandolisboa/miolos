import { generateBinairo } from "@miolos/games/binairo";
import { generateColoredNonogram } from "@miolos/games/colored-nonogram";
import { generateCrossword } from "@miolos/games/crossword";
import { generateNonogram } from "@miolos/games/nonogram";
import { generateQueens } from "@miolos/games/queens";
import type { SudokuVariant } from "@miolos/games/sudoku";
import { generateSudokuVariant } from "@miolos/games/sudoku-variants";

import {
  generateBinairoOffThread,
  generateCrosswordOffThread,
  generateSudokuOffThread,
} from "../free-play/off-thread";
import { openStorage } from "../platform/storage";

const LONG_STOP_MS = 50;
const BLOCKED_SHARE = 0.1;
const SUDOKU_BUDGET_MS = 10_000;

export function summarise(samples: readonly number[]) {
  const sorted = [...samples].sort((a, b) => a - b);
  const at = (share: number) =>
    Math.round((sorted[Math.ceil(share * sorted.length) - 1] ?? 0) * 10) / 10;
  return { n: sorted.length, p50: at(0.5), p95: at(0.95), max: at(1) };
}

export type Summary = ReturnType<typeof summarise>;

// Returns every gap between frames on the JS thread, which is not what the screen
// shows. The last one is still open when stopped, so a blocked thread is counted.
export function watchFrames(): () => number[] {
  const gaps: number[] = [];
  let last = performance.now();
  const gap = () => {
    const now = performance.now();
    gaps.push(now - last);
    last = now;
  };
  let frame = requestAnimationFrame(function tick() {
    gap();
    frame = requestAnimationFrame(tick);
  });
  return () => {
    cancelAnimationFrame(frame);
    gap();
    return gaps;
  };
}

export function judgeFreeze(gaps: readonly number[], ms: number) {
  const blocked = gaps.reduce(
    (sum, gap) => sum + Math.max(0, gap - LONG_STOP_MS),
    0,
  );
  return {
    maxGap: Math.round(Math.max(...gaps)),
    blocked: Math.round(blocked),
    ms: Math.round(ms),
    passed: blocked <= ms * BLOCKED_SHARE,
  };
}

export type Freeze = ReturnType<typeof judgeFreeze> & {
  readonly name: string;
};

const sudokuOffThread = (variant: SudokuVariant) => (seed: number) =>
  // A build tries the seeds after its own, so the samples stand apart.
  generateSudokuOffThread({ seeds: [seed * 1_000], weekday: 7, variant });

const watched: readonly (readonly [
  string,
  number,
  (seed: number) => Promise<unknown>,
])[] = [
  [
    "50 Binairo difícil",
    50,
    (seed) => generateBinairoOffThread({ seed, weekday: 7 }),
  ],
  ["5 Sudoku difícil", 5, sudokuOffThread("classic")],
  ["20 Cruzadinha 7×7", 20, (seed) => generateCrosswordOffThread(seed, 7)],
];

export async function freezeCheck(): Promise<readonly Freeze[]> {
  const freezes: Freeze[] = [];
  for (const [name, seeds, generate] of watched) {
    const stop = watchFrames();
    const start = performance.now();
    for (let seed = 1; seed <= seeds; seed++) {
      await generate(seed);
    }
    freezes.push({ name, ...judgeFreeze(stop(), performance.now() - start) });
  }
  return freezes;
}

export async function timeSeeds(
  run: (seed: number) => unknown,
  seeds = 200,
  budgetMs = 20_000,
): Promise<Summary> {
  const samples: number[] = [];
  const start = performance.now();
  for (let seed = 0; seed < seeds; seed++) {
    if (seed > 0 && performance.now() - start >= budgetMs) {
      break;
    }
    await new Promise((resolve) => setTimeout(resolve, 0));
    const at = performance.now();
    try {
      await run(seed);
    } catch {
      // A seed the generator gives up on still cost the wait.
    }
    samples.push(performance.now() - at);
  }
  return summarise(samples);
}

const sudoku = (weekday: 4 | 7, variant: SudokuVariant) => (seed: number) =>
  generateSudokuVariant({ seed, weekday, variant });

export const waitingRows: readonly (readonly [
  string,
  (seed: number) => unknown,
  number?,
])[] = [
  ["Binairo leve", (seed) => generateBinairo({ seed, weekday: 1 })],
  ["Binairo médio", (seed) => generateBinairo({ seed, weekday: 4 })],
  ["Binairo difícil", (seed) => generateBinairo({ seed, weekday: 7 })],
  ["Rainhas 1", (seed) => generateQueens({ seed, weekday: 1 })],
  ["Rainhas 4", (seed) => generateQueens({ seed, weekday: 4 })],
  ["Rainhas 7", (seed) => generateQueens({ seed, weekday: 7 })],
  ["Cruzadinha 5", (seed) => generateCrossword(seed, 5)],
  ["Cruzadinha 7", (seed) => generateCrossword(seed, 7)],
  ["Sudoku médio", sudoku(4, "classic"), SUDOKU_BUDGET_MS],
  ["Sudoku difícil", sudoku(7, "classic"), SUDOKU_BUDGET_MS],
  ["Sudoku Diagonal", sudoku(7, "diagonal"), SUDOKU_BUDGET_MS],
  ["Sudoku Formas", sudoku(7, "irregular"), SUDOKU_BUDGET_MS],
  [
    "Sudoku difícil, fora da linha",
    sudokuOffThread("classic"),
    SUDOKU_BUDGET_MS,
  ],
  [
    "Sudoku Diagonal, fora da linha",
    sudokuOffThread("diagonal"),
    SUDOKU_BUDGET_MS,
  ],
  [
    "Sudoku Formas, fora da linha",
    sudokuOffThread("irregular"),
    SUDOKU_BUDGET_MS,
  ],
  ["Nonogram 15", (seed) => generateNonogram(seed, 7)],
  ["Cores 15", (seed) => generateColoredNonogram(seed, 15)],
];

export function writeCost(): Summary {
  const store = openStorage();
  const key = "miolos-dev-write";
  const value = "x".repeat(2048);
  const samples = Array.from({ length: 100 }, (_unused, i) => {
    const at = performance.now();
    store.setItem(key, `${i}${value}`.slice(0, 2048));
    return performance.now() - at;
  });
  store.removeItem(key);
  return summarise(samples);
}
