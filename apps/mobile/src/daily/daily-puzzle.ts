import {
  dailyPuzzleResponseSchema,
  type DailyPuzzleResponse,
  type Game,
} from "@miolos/core";
import { apiBaseUrl, parseJsonResponse } from "@miolos/play/api/client";
import { rereadDayTruth } from "@miolos/play/day/day-truth";
import { platform } from "@miolos/play/platform";

import { failure, type Failure } from "../platform/network";
import { readStored, writeStored } from "../platform/stored-json";

export type DailyPuzzle<G extends Game> = Extract<
  DailyPuzzleResponse,
  { game: G }
>;

export type DailyAnswer<G extends Game> =
  | { readonly kind: "puzzle"; readonly puzzle: DailyPuzzle<G> }
  | { readonly kind: "missing" }
  | { readonly kind: "failed"; readonly because: Failure };

const slot = (game: Game) => `miolos:daily:${game}`;

const isOf = <G extends Game>(
  game: G,
  puzzle: DailyPuzzleResponse | undefined,
): puzzle is DailyPuzzle<G> => puzzle?.game === game;

export function readDailyPuzzle<G extends Game>(
  game: G,
  day: string,
): DailyPuzzle<G> | undefined {
  const puzzle = readStored(slot(game), dailyPuzzleResponseSchema);
  return isOf(game, puzzle) && puzzle.date === day ? puzzle : undefined;
}

export async function fetchDailyPuzzle<G extends Game>(
  game: G,
  day: string,
): Promise<DailyAnswer<G>> {
  const url = apiBaseUrl("the daily puzzle cannot be read");
  try {
    if (url === undefined) {
      return { kind: "failed", because: "server" };
    }
    const response = await platform().http.send(`${url}/daily/${game}`);
    if (response.status === 404) {
      return { kind: "missing" };
    }
    const puzzle = response.ok
      ? await parseJsonResponse(response, dailyPuzzleResponseSchema)
      : undefined;
    if (!isOf(game, puzzle) || puzzle.date < day) {
      return { kind: "failed", because: "server" };
    }
    writeStored(slot(game), puzzle);
    if (puzzle.date > day) {
      rereadDayTruth();
    }
    return { kind: "puzzle", puzzle };
  } catch {
    return { kind: "failed", because: failure() };
  }
}
