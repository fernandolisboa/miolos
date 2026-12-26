import {
  addDays,
  archiveDayResponseSchema,
  archiveResponseSchema,
  dailyPuzzleResponseSchema,
  type Game,
  GAMES,
  recordFor,
} from "@miolos/core";
import { collectKeys, FORBIDDEN_DAILY_KEYS } from "@miolos/core/testing";
import { eq, sql } from "@miolos/db";
import {
  dailyPuzzles,
  insertDailyPuzzle,
  todaySaoPaulo,
} from "@miolos/db/publishing";
import { createTestDb } from "@miolos/db/testing";
import { generateBinairo } from "@miolos/games/binairo";
import { generateCrossword } from "@miolos/games/crossword";
import { generateMinesweeperDaily } from "@miolos/games/minesweeper";
import { generateNonogram } from "@miolos/games/nonogram";
import { generateQueens } from "@miolos/games/queens";
import { generateDailySudoku } from "@miolos/games/sudoku";
import { NextRequest } from "next/server";
import {
  afterAll,
  afterEach,
  beforeAll,
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from "vitest";

import * as archive from "../app/archive/route";
import * as binairo from "../app/archive/binairo/route";
import * as crossword from "../app/archive/crossword/route";
import * as day from "../app/archive/day/route";
import * as minesweeper from "../app/archive/minesweeper/route";
import * as nonogram from "../app/archive/nonogram/route";
import * as queens from "../app/archive/queens/route";
import * as sudoku from "../app/archive/sudoku/route";
import * as termo from "../app/archive/termo/route";

let ctx: Awaited<ReturnType<typeof createTestDb>>;

const { getDb } = vi.hoisted(() => ({ getDb: vi.fn() }));

vi.mock("../src/db", () => ({ getDb }));

const seeded = { seed: 11, weekday: 1 } as const;

const contents: Record<Game, unknown> = {
  binairo: generateBinairo(seeded),
  crossword: generateCrossword(7),
  minesweeper: generateMinesweeperDaily(seeded),
  nonogram: generateNonogram(seeded.seed, seeded.weekday),
  queens: generateQueens(seeded),
  sudoku: generateDailySudoku(seeded),
  termo: { canonical: "então", normalized: "entao" },
};

const puzzles = {
  binairo,
  crossword,
  minesweeper,
  nonogram,
  queens,
  sudoku,
  termo,
} satisfies Record<Game, unknown>;

const dated = [["day", day], ...Object.entries(puzzles)] as const;

const ALL = recordFor(GAMES, () => true);

let yesterday: string;
let today: string;
let tomorrow: string;
let killed: string;

beforeAll(async () => {
  ctx = await createTestDb();
}, 30_000);

beforeEach(async () => {
  getDb.mockImplementation(() => ctx.db);
  await ctx.db.execute(sql`truncate table daily_puzzles`);
  today = await todaySaoPaulo(ctx.db);
  yesterday = addDays(today, -1);
  tomorrow = addDays(today, 1);
  killed = addDays(today, -2);
  for (const date of [killed, yesterday, today, tomorrow]) {
    for (const game of GAMES) {
      await insertDailyPuzzle(ctx.db, {
        game,
        date,
        seed: seeded.seed,
        content: contents[game],
      });
    }
  }
  await ctx.db
    .update(dailyPuzzles)
    .set({ publishedAt: sql`now() - interval '9 days'` });
  await kill(eq(dailyPuzzles.date, killed));
});

afterEach(() => {
  vi.unstubAllEnvs();
});

afterAll(async () => {
  await ctx.close();
});

async function kill(where: ReturnType<typeof sql>): Promise<void> {
  await ctx.db
    .update(dailyPuzzles)
    .set({ killedAt: sql`now()` })
    .where(where);
}

type DatedRoute = { GET: (request: NextRequest) => Promise<Response> };

async function answerOf(response: Response) {
  expect(response.headers.get("cache-control")).toBe("no-store");
  const body: unknown = await response.json();
  const keys = collectKeys(body);
  expect(FORBIDDEN_DAILY_KEYS.filter((key) => keys.has(key))).toEqual([]);
  expect(JSON.stringify(body)).not.toMatch(/então|entao/);
  return { status: response.status, body };
}

const read = async ({ GET }: DatedRoute, search: string) =>
  answerOf(
    await GET(new NextRequest(`http://localhost:3001/archive/x${search}`)),
  );

const readOn = (route: DatedRoute, date: string) =>
  read(route, `?date=${date}`);

const readDates = async () => answerOf(await archive.GET());

const NO_PUZZLE = { status: 404, body: { error: "no-puzzle" } };

describe("GET /archive, /archive/day and /archive/<game> (#491, ADR-0194)", () => {
  it("T-API-S1218: /archive lists the past day alone, never today, tomorrow or a killed day, and an empty archive is an empty list", async () => {
    const { status, body } = await readDates();
    expect(status).toBe(200);
    expect(body).toEqual({ dates: [yesterday] });
    expect(archiveResponseSchema.parse(body)).toEqual(body);

    await kill(eq(dailyPuzzles.date, yesterday));
    expect(await readDates()).toEqual({ status: 200, body: { dates: [] } });
  });

  it("T-API-S1219: /archive/day names every game of a past day", async () => {
    const { status, body } = await readOn(day, yesterday);
    expect(status).toBe(200);
    expect(body).toEqual({ date: yesterday, games: ALL });
    expect(archiveDayResponseSchema.parse(body)).toEqual(body);
  });

  it.each(GAMES)(
    "T-API-S1220: /archive/%s serves the past day's puzzle in the daily's own contract",
    async (game) => {
      const { status, body } = await readOn(puzzles[game], yesterday);
      expect(status).toBe(200);
      expect(body).toMatchObject({ game, date: yesterday });
      expect(dailyPuzzleResponseSchema.parse(body)).toEqual(body);
    },
  );

  it.each(dated)(
    "T-API-S1221: /archive/%s answers today, a future, a killed and a never published day alike",
    async (_name, route) => {
      for (const date of [today, tomorrow, killed, "2001-02-03"]) {
        expect(await readOn(route, date), date).toEqual(NO_PUZZLE);
      }
    },
  );

  it.each(dated)(
    "T-API-S1222: /archive/%s refuses a missing or impossible date before it reads the database",
    async (_name, route) => {
      getDb.mockClear();
      for (const search of [
        "",
        "?date=",
        "?date=2026-02-30",
        "?date=ontem",
        "?date=0000-01-01",
        "?date=2026-01-01T00:00:00Z",
        `?date=${yesterday}%20`,
        `?data=${yesterday}`,
      ]) {
        expect(await read(route, search), search).toEqual({
          status: 400,
          body: { error: "invalid-date" },
        });
      }
      expect(getDb).not.toHaveBeenCalled();
    },
  );

  it.each(GAMES)(
    "T-API-S1223: %s killed between two reads is gone from the next one, and the day's last kill takes the date with it",
    async (game) => {
      expect((await readOn(puzzles[game], yesterday)).status).toBe(200);
      await kill(eq(dailyPuzzles.game, game));

      expect(await readOn(puzzles[game], yesterday)).toEqual(NO_PUZZLE);
      expect((await readOn(day, yesterday)).body).toEqual({
        date: yesterday,
        games: { ...ALL, [game]: false },
      });
      expect((await readDates()).body).toEqual({ dates: [yesterday] });

      await kill(eq(dailyPuzzles.date, yesterday));
      expect(await readOn(day, yesterday)).toEqual(NO_PUZZLE);
      expect((await readDates()).body).toEqual({ dates: [] });
    },
  );

  it("T-API-S1224: a database failure is an uncached 500 on every route", async () => {
    getDb.mockImplementation(() => {
      throw new Error("connection lost");
    });
    const failed = { status: 500, body: { error: "internal" } };
    expect(await readDates()).toEqual(failed);
    for (const [name, route] of dated) {
      expect(await readOn(route, yesterday), name).toEqual(failed);
    }
  });

  it("T-API-S1225: every route is force-dynamic and grants the browser nothing", async () => {
    vi.stubEnv("WEB_ORIGIN", "https://miolos.app");
    for (const [name, route] of dated) {
      expect(route.dynamic, name).toBe("force-dynamic");
      const { headers } = await route.GET(
        new NextRequest(`http://localhost:3001/archive/x?date=${yesterday}`),
      );
      expect(headers.get("access-control-allow-origin"), name).toBeNull();
    }
    expect(archive.dynamic).toBe("force-dynamic");
  });
});
