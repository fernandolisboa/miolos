import type {
  CompletionRequest,
  DailyPuzzleResponse,
  Game,
} from "@miolos/core";
import { fireEvent, screen } from "@testing-library/react-native";
import type { ComponentType } from "react";

import { aDay, TODAY } from "./a-day";
import { reply, type Route } from "./api";
import { answers, open } from "./open-screen";

const load = <T extends object>(path: string) => jest.requireActual<T>(path);

const PAGES: Record<Game, () => ComponentType> = {
  termo: () =>
    load<typeof import("../src/app/termo")>("../src/app/termo").default,
  binairo: () =>
    load<typeof import("../src/app/binairo")>("../src/app/binairo").default,
  sudoku: () =>
    load<typeof import("../src/app/sudoku")>("../src/app/sudoku").default,
  nonogram: () =>
    load<typeof import("../src/app/nonogram")>("../src/app/nonogram").default,
  queens: () =>
    load<typeof import("../src/app/rainhas")>("../src/app/rainhas").default,
  crossword: () =>
    load<typeof import("../src/app/cruzadinha")>("../src/app/cruzadinha")
      .default,
  minesweeper: () =>
    load<typeof import("../src/app/campo-minado")>("../src/app/campo-minado")
      .default,
};

export const record: Route = ({ body }) => {
  const sent = body as CompletionRequest;
  return reply(200, {
    game: sent.game,
    date: sent.date,
    outcome: "hit" in sent && sent.hit !== null ? "lost" : "won",
    onTime: true,
    recorded: true,
    elapsedMs: sent.elapsedMs,
    hintsUsed: sent.hintsUsed,
  });
};

export const openDaily = (
  puzzle: DailyPuzzleResponse,
  routes: Record<string, Route> = {},
  options: Partial<Parameters<typeof open>[0]> = {},
) =>
  open({
    page: PAGES[puzzle.game],
    ...options,
    routes: {
      "/day": answers(aDay(TODAY)),
      [`/daily/${puzzle.game}`]: answers(puzzle),
      "/completions": record,
      "/streak": answers({ date: TODAY, streak: 3, todayCounts: true }),
      "/hints": answers({ freeHintsPerPuzzle: 3 }),
      ...routes,
    },
  });

export const cell = (index: number) => screen.getByTestId(`cell-${index}`);

export const write = (index: number, actionName: string) =>
  fireEvent(cell(index), "accessibilityAction", {
    nativeEvent: { actionName },
  });

export const measure = () =>
  fireEvent(screen.getByTestId("board-well"), "layout", {
    nativeEvent: { layout: { x: 0, y: 0, width: 340, height: 480 } },
  });
