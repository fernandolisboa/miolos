import {
  dailyBinairoResponseSchema,
  dailyMinesweeperResponseSchema,
  dailyNonogramResponseSchema,
  dailyQueensResponseSchema,
  dailySudokuResponseSchema,
  dailyTermoResponseSchema,
} from "@miolos/core";
import { generateBinairo } from "@miolos/games/binairo";
import { generateMinesweeperDaily } from "@miolos/games/minesweeper";
import { generateNonogram } from "@miolos/games/nonogram";
import { generateQueens } from "@miolos/games/queens";
import { generateDailySudoku } from "@miolos/games/sudoku";
import { act } from "@testing-library/react";
import type { ReactElement } from "react";
import { hydrateRoot } from "react-dom/client";
import { renderToString } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { ArchiveBinairoScreen } from "../src/archive/binairo-screen";
import { ArchiveCrosswordScreen } from "../src/archive/crossword-screen";
import { ArchiveMinesweeperScreen } from "../src/archive/minesweeper-screen";
import { ArchiveNonogramScreen } from "../src/archive/nonogram-screen";
import { ArchiveQueensScreen } from "../src/archive/queens-screen";
import { ArchiveSudokuScreen } from "../src/archive/sudoku-screen";
import { ArchiveTermoScreen } from "../src/archive/termo-screen";
import { BinairoScreen } from "../src/binairo/binairo-screen";
import { CrosswordScreen } from "../src/crossword/crossword-screen";
import { MinesweeperScreen } from "../src/minesweeper/minesweeper-screen";
import { NonogramScreen } from "../src/nonogram/nonogram-screen";
import { QueensScreen } from "../src/queens/queens-screen";
import { SudokuScreen } from "../src/sudoku/sudoku-screen";
import { TermoScreen } from "../src/termo/termo-screen";
import { SEVEN_DAILY } from "./crossword-seven";

const DATE = "2026-08-01";
const SEED = 20_260_801;

const binairoPuzzle = generateBinairo({ seed: SEED, weekday: 1 });
const BINAIRO = dailyBinairoResponseSchema.parse({
  game: "binairo",
  date: DATE,
  size: binairoPuzzle.size,
  givens: binairoPuzzle.givens,
});

const sudokuPuzzle = generateDailySudoku({ seed: SEED, weekday: 1 });
const SUDOKU = dailySudokuResponseSchema.parse({
  game: "sudoku",
  date: DATE,
  givens: sudokuPuzzle.givens,
  tier: sudokuPuzzle.tier,
});

const nonogramPuzzle = generateNonogram(SEED, 1);
const NONOGRAM = dailyNonogramResponseSchema.parse({
  game: "nonogram",
  date: DATE,
  size: nonogramPuzzle.size,
  clues: nonogramPuzzle.clues,
});

const queensPuzzle = generateQueens({ seed: SEED, weekday: 1 });
const QUEENS = dailyQueensResponseSchema.parse({
  game: "queens",
  date: DATE,
  size: queensPuzzle.size,
  regions: queensPuzzle.regions,
});

const minefield = generateMinesweeperDaily({ seed: SEED, weekday: 5 });
const MINESWEEPER = dailyMinesweeperResponseSchema.parse({
  game: "minesweeper",
  date: DATE,
  rows: minefield.rows,
  columns: minefield.columns,
  mines: minefield.mines,
  start: minefield.start,
});

const TERMO = dailyTermoResponseSchema.parse({ game: "termo", date: DATE });

const SCREENS: readonly (readonly [string, () => ReactElement])[] = [
  ["/sudoku", () => <SudokuScreen daily={SUDOKU} />],
  ["/binairo", () => <BinairoScreen daily={BINAIRO} />],
  ["/nonogram", () => <NonogramScreen daily={NONOGRAM} />],
  ["/rainhas", () => <QueensScreen daily={QUEENS} />],
  ["/cruzadinha", () => <CrosswordScreen daily={SEVEN_DAILY} />],
  ["/campo-minado", () => <MinesweeperScreen daily={MINESWEEPER} />],
  ["/termo", () => <TermoScreen daily={TERMO} />],
];

const ARCHIVED: readonly (readonly [string, () => ReactElement])[] = [
  ["sudoku", () => <ArchiveSudokuScreen daily={SUDOKU} />],
  ["binairo", () => <ArchiveBinairoScreen daily={BINAIRO} />],
  ["nonogram", () => <ArchiveNonogramScreen daily={NONOGRAM} />],
  ["rainhas", () => <ArchiveQueensScreen daily={QUEENS} />],
  ["cruzadinha", () => <ArchiveCrosswordScreen daily={SEVEN_DAILY} />],
  ["campo-minado", () => <ArchiveMinesweeperScreen daily={MINESWEEPER} />],
  ["termo", () => <ArchiveTermoScreen daily={TERMO} />],
];

let root: ReturnType<typeof hydrateRoot> | undefined;
let container: HTMLDivElement;

beforeEach(() => {
  window.localStorage.clear();
  vi.stubEnv("NEXT_PUBLIC_API_URL", "https://api.example.test");
  vi.stubGlobal(
    "fetch",
    vi.fn(() => new Promise<Response>(() => undefined)),
  );
});

afterEach(() => {
  act(() => {
    root?.unmount();
  });
  root = undefined;
  container.remove();
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});

async function paintThenHydrate(screen: () => ReactElement) {
  container = document.createElement("div");
  container.innerHTML = renderToString(screen());
  document.body.append(container);
  const painted = {
    title: container.querySelector("h1"),
    state: container
      .querySelector("[data-play-state]")
      ?.getAttribute("data-play-state"),
  };
  const recovered = vi.fn();
  await act(async () => {
    root = hydrateRoot(container, screen(), {
      onRecoverableError: recovered,
    });
    await Promise.resolve();
  });
  return { painted, recovered };
}

async function expectOneTitle(screen: () => ReactElement) {
  const { painted, recovered } = await paintThenHydrate(screen);

  expect(painted.state).toBe("skeleton");
  expect(painted.title).not.toBeNull();
  expect(
    container
      .querySelector("[data-play-state]")
      ?.getAttribute("data-play-state"),
  ).toBe("playing");
  expect(container.querySelector("h1")).toBe(painted.title);
  expect(recovered).not.toHaveBeenCalled();
}

describe("a daily draws its title once (T-WEB-S2623)", () => {
  it.each(SCREENS)(
    "%s keeps the server's <h1> node when the board arrives",
    async (_route, screen) => {
      await expectOneTitle(screen);
    },
  );
});

describe("an archive day draws its title once (T-WEB-S2624)", () => {
  it.each(ARCHIVED)(
    "%s keeps the server's <h1> node when the board arrives",
    async (_game, screen) => {
      await expectOneTitle(screen);
    },
  );
});
