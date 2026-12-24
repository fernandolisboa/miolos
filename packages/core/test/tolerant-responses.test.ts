import { describe, expect, it } from "vitest";

import {
  completionResponseSchema,
  dayResponseSchema,
  GAMES,
  recordFor,
  streakResponseSchema,
} from "../src/index";

describe("an installed app reads a response that grew (ADR-0168)", () => {
  it("T-CORE-S381: /day with an eighth game and extra fields at every level parses and drops them", () => {
    const known = {
      date: "2026-12-24",
      games: {
        ...recordFor(GAMES, () => ({ status: "pending" as const })),
        sudoku: { status: "completed", elapsedMs: 61_000, hintsUsed: 1 },
      },
    };
    expect(
      dayResponseSchema.parse({
        ...known,
        season: "verao",
        games: {
          ...known.games,
          sudoku: { ...known.games.sudoku, stars: 3 },
          xadrez: { status: "completed", elapsedMs: 9_000 },
        },
      }),
    ).toStrictEqual(known);
  });

  it("T-CORE-S381a: /streak drops an extra field, and a completion may name a game this build does not know", () => {
    const streak = { date: "2026-12-24", streak: 4, todayCounts: true };
    expect(streakResponseSchema.parse({ ...streak, best: 9 })).toStrictEqual(
      streak,
    );

    const completion = {
      game: "xadrez",
      date: "2026-12-24",
      outcome: "won",
      onTime: true,
      recorded: true,
      elapsedMs: 61_000,
      hintsUsed: 0,
    };
    expect(
      completionResponseSchema.parse({ ...completion, stars: 3 }),
    ).toStrictEqual(completion);
  });
});
