import type { DailyBinairoResponse } from "@miolos/core";
import type { BinairoSolvedGrid } from "@miolos/games/binairo";

import {
  initPlayState,
  isSolvedGrid,
  mergedGrid,
  playReducer,
  type PlayState,
} from "../src/binairo/state";
import { recordHeader, type BinairoPlayRecord } from "../src/play/play-record";

export const DATE = "2026-12-24";

const GIVENS =
  "1.11....00.1.0.11..01100001..1.101.1........010..01.1..001001101";
const SOLUTION =
  "1011001000110011110011000010110101010011110101001010101001001101";

const solution: BinairoSolvedGrid = [...SOLUTION].map((cell) =>
  cell === "1" ? 1 : 0,
);

export const DAILY: DailyBinairoResponse = {
  game: "binairo",
  date: DATE,
  size: 8,
  givens: [...GIVENS].map((cell) =>
    cell === "." ? null : cell === "1" ? 1 : 0,
  ),
};

export function freshBoard(): PlayState {
  return initPlayState(DAILY, solution);
}

export function solve(board: PlayState): PlayState {
  return solution.reduce<PlayState>(
    (state, value, index) =>
      state.givens[index] === null
        ? playReducer(state, { type: "tap", index, press: "tap", first: value })
        : state,
    board,
  );
}

export function solvedBinairoRecord(): BinairoPlayRecord {
  const started = playReducer(freshBoard(), {
    type: "restore",
    record: undefined,
    now: 0,
  });
  const running = playReducer(started, { type: "resume", now: 1_000 });
  const board = playReducer(solve(running), { type: "pause", now: 63_000 });
  const merged = mergedGrid(board);
  if (board.status !== "solved" || !isSolvedGrid(merged)) {
    throw new Error("the fixture's solution does not solve its board");
  }
  return {
    ...recordHeader(board, 63_000, true, board.hint.used),
    game: "binairo",
    entries: [...board.entries],
    grid: [...merged],
  };
}
