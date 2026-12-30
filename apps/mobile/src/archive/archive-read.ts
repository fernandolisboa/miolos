import {
  archiveDayResponseSchema,
  archiveResponseSchema,
  dailyPuzzleResponseSchema,
  type Game,
} from "@miolos/core";
import { apiBaseUrl, parseJsonResponse } from "@miolos/play/api/client";
import { platform } from "@miolos/play/platform";
import { DAY_GAMES } from "@miolos/play/play/day-games";

import type { DailyPuzzle } from "../daily/daily-puzzle";
import { failure, type Failure } from "../platform/network";

export type ArchiveAnswer<T> =
  | { readonly kind: "read"; readonly value: T }
  | { readonly kind: "missing" }
  | { readonly kind: "failed"; readonly because: Failure };

export const readArchiveDates = () =>
  read("archive", archiveResponseSchema, ({ dates }) => dates);

export const readArchiveDay = (date: string) =>
  read(
    `archive/day?date=${encodeURIComponent(date)}`,
    archiveDayResponseSchema,
    ({ games }) => DAY_GAMES.filter((game) => games[game]),
  );

export const readArchivedPuzzle = <G extends Game>(game: G, date: string) =>
  read(
    `archive/${game}?date=${encodeURIComponent(date)}`,
    dailyPuzzleResponseSchema,
    (puzzle) =>
      puzzle.game === game && puzzle.date === date
        ? (puzzle as DailyPuzzle<G>)
        : undefined,
  );

// A 400 is a date the address made up, so asking again cannot help.
const GONE = [400, 404];

async function read<B, T>(
  path: string,
  schema: Parameters<typeof parseJsonResponse<B>>[1],
  take: (body: B) => T | undefined,
): Promise<ArchiveAnswer<T>> {
  const url = apiBaseUrl("the archive cannot be read");
  try {
    if (url === undefined) {
      return { kind: "failed", because: "server" };
    }
    const response = await platform().http.send(`${url}/${path}`);
    if (GONE.includes(response.status)) {
      return { kind: "missing" };
    }
    const body = response.ok
      ? await parseJsonResponse(response, schema)
      : undefined;
    const value = body === undefined ? undefined : take(body);
    return value === undefined
      ? { kind: "failed", because: "server" }
      : { kind: "read", value };
  } catch {
    return { kind: "failed", because: failure() };
  }
}
