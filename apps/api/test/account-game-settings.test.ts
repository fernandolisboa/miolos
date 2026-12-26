import { eq, sessions, sql, users } from "@miolos/db";
import { createTestDb } from "@miolos/db/testing";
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

import * as stateRoute from "../app/account/game-settings/state/route";
import * as writeRoute from "../app/account/game-settings/route";
import { writeGameSettings } from "../src/account/service";
import { generateSessionToken, hashSessionToken } from "../src/session/token";
import { jsonHeaders } from "./push-helpers";

let ctx: Awaited<ReturnType<typeof createTestDb>>;

vi.mock("../src/db", () => ({
  getDb: () => ctx.db,
}));

beforeAll(async () => {
  ctx = await createTestDb();
}, 30_000);

beforeEach(async () => {
  await ctx.db.execute(sql`truncate table users cascade`);
  vi.stubEnv("WEB_ORIGIN", "https://miolos.app");
});

afterEach(() => {
  vi.unstubAllEnvs();
});

afterAll(async () => {
  await ctx.close();
});

async function createSession(): Promise<{ token: string; userId: string }> {
  const inserted = await ctx.db.insert(users).values({}).returning();
  const user = inserted[0];
  if (!user) {
    throw new Error("users insert returned no row");
  }
  const token = generateSessionToken();
  await ctx.db
    .insert(sessions)
    .values({ tokenHash: await hashSessionToken(token), userId: user.id });
  return { token, userId: user.id };
}

async function storedSettings(userId: string): Promise<unknown> {
  const rows = await ctx.db
    .select({ settings: users.gameSettings })
    .from(users)
    .where(eq(users.id, userId));
  const row = rows[0];
  if (!row) {
    throw new Error("user row is gone");
  }
  return row.settings;
}

function write(headers: Headers, body: string): Promise<Response> {
  return writeRoute.POST(
    new NextRequest("http://localhost:3001/account/game-settings", {
      method: "POST",
      headers,
      body,
    }),
  );
}

function readState(token?: string): Promise<Response> {
  return stateRoute.GET(
    new NextRequest("http://localhost:3001/account/game-settings/state", {
      headers: jsonHeaders(token),
    }),
  );
}

const SETTINGS = {
  showClock: false,
  games: { binairo: { firstValue: 0 }, nonogram: { lineCross: "off" } },
};

describe("GET /account/game-settings/state and POST /account/game-settings (#317, ADR-0149)", () => {
  it("T-API-S364: a fresh account holds no copy; a write is merged into the copy and the read returns it; a stored copy out of bounds reads as none", async () => {
    const { token, userId } = await createSession();

    const fresh = await readState(token);
    expect(fresh.status).toBe(200);
    expect(await fresh.json()).toEqual({ settings: null });

    const saved = await write(
      jsonHeaders(token),
      JSON.stringify({ settings: SETTINGS }),
    );
    expect(saved.status).toBe(200);
    expect(await saved.json()).toEqual({ saved: true });
    expect(await storedSettings(userId)).toEqual(SETTINGS);
    expect(await (await readState(token)).json()).toEqual({
      settings: SETTINGS,
    });

    await write(
      jsonHeaders(token),
      JSON.stringify({ settings: { showClock: true } }),
    );
    expect(await (await readState(token)).json()).toEqual({
      settings: { ...SETTINGS, showClock: true },
    });

    await ctx.db
      .update(users)
      .set({ gameSettings: [1, 2] })
      .where(eq(users.id, userId));
    const odd = await readState(token);
    expect(odd.status).toBe(200);
    expect(await odd.json()).toEqual({ settings: null });
  });

  it("T-API-S365: the write takes the shared preamble, refuses a payload over its bounds, and writes nothing; the read is 401 without a session", async () => {
    const { token, userId } = await createSession();
    const good = JSON.stringify({ settings: SETTINGS });
    const cross = jsonHeaders(token);
    cross.set("sec-fetch-site", "cross-site");
    const text = new Headers({ "content-type": "text/plain" });
    text.set("cookie", jsonHeaders(token).get("cookie") ?? "");
    const cases: { headers: Headers; body: string; status: number }[] = [
      { headers: cross, body: good, status: 403 },
      { headers: text, body: good, status: 415 },
      { headers: jsonHeaders(), body: good, status: 401 },
      { headers: jsonHeaders(token), body: "{", status: 400 },
      {
        headers: jsonHeaders(token),
        body: JSON.stringify({ settings: null }),
        status: 400,
      },
      {
        headers: jsonHeaders(token),
        body: JSON.stringify({ settings: SETTINGS, userId }),
        status: 400,
      },
      {
        headers: jsonHeaders(token),
        body: JSON.stringify({ settings: { a: { b: { c: { d: true } } } } }),
        status: 400,
      },
      {
        headers: jsonHeaders(token),
        body: JSON.stringify({ settings: { note: "x".repeat(5000) } }),
        status: 400,
      },
    ];
    for (const { headers, body, status } of cases) {
      const response = await write(headers, body);
      expect(response.status, String(status)).toBe(status);
      expect(response.headers.get("access-control-allow-origin")).toBe(
        "https://miolos.app",
      );
    }
    expect(await storedSettings(userId)).toBeNull();
    expect(Object.keys(writeRoute).sort()).toEqual([
      "OPTIONS",
      "POST",
      "dynamic",
    ]);

    expect((await readState()).status).toBe(401);
  });
});

describe("a settings write keeps what it does not name (#492, ADR-0195)", () => {
  async function stored(settings: unknown) {
    const session = await createSession();
    await ctx.db
      .update(users)
      .set({ gameSettings: settings })
      .where(eq(users.id, session.userId));
    return session;
  }

  const post = (token: string, settings: unknown) =>
    write(jsonHeaders(token), JSON.stringify({ settings }));

  async function loseUpdates(count: number) {
    await ctx.db.execute(sql`create sequence update_tries`);
    await ctx.db.execute(
      sql.raw(`
        create function lose_update() returns trigger language plpgsql as $$
        begin
          if nextval('update_tries') <= ${String(count)} then
            return null;
          end if;
          return new;
        end $$`),
    );
    await ctx.db.execute(sql`
      create trigger lose_update before update on users
      for each row execute function lose_update()
    `);
  }

  afterEach(async () => {
    await ctx.db.execute(sql`drop trigger if exists lose_update on users`);
    await ctx.db.execute(sql`drop function if exists lose_update`);
    await ctx.db.execute(sql`drop sequence if exists update_tries`);
  });

  it("T-API-S1238: an older app's write keeps a newer game's settings and a newer switch of a game it knows", async () => {
    const { token, userId } = await stored({
      showClock: true,
      haptics: "strong",
      games: {
        sudoku: { showErrors: false, newerSwitch: true },
        newerGame: { level: 3 },
      },
    });

    const response = await post(token, {
      showClock: false,
      games: { sudoku: { showErrors: true }, binairo: { firstValue: 0 } },
    });

    expect(response.status).toBe(200);
    expect(await storedSettings(userId)).toEqual({
      showClock: false,
      haptics: "strong",
      games: {
        sudoku: { showErrors: true, newerSwitch: true },
        newerGame: { level: 3 },
        binairo: { firstValue: 0 },
      },
    });
  });

  it("T-API-S1239: a value written over a group, or a group over a value, replaces it", async () => {
    const { token, userId } = await stored({
      games: { sudoku: { showErrors: true } },
      clock: "big",
    });
    await post(token, { games: false, clock: { size: 2 } });
    expect(await storedSettings(userId)).toEqual({
      games: false,
      clock: { size: 2 },
    });
  });

  it("T-API-S1240: a setting named like an inherited property is a plain setting", async () => {
    const { token, userId } = await stored({ showClock: true });
    const settings = { constructor: { name: 1 }, toString: true };
    expect((await post(token, settings)).status).toBe(200);
    expect(await storedSettings(userId)).toEqual({
      showClock: true,
      ...settings,
    });
  });

  it("T-API-S1241: two writes at once both land", async () => {
    const { userId } = await stored({ showClock: true });
    await Promise.all([
      writeGameSettings(ctx.db, userId, { games: { sudoku: { a: true } } }),
      writeGameSettings(ctx.db, userId, { games: { queens: { b: true } } }),
    ]);
    expect(await storedSettings(userId)).toEqual({
      showClock: true,
      games: { sudoku: { a: true }, queens: { b: true } },
    });
  });

  it("T-API-S1242: a write that lost the race twice lands on the third try; one that lost it three times is a 500 and stores nothing", async () => {
    const { token, userId } = await createSession();

    await loseUpdates(2);
    expect((await post(token, { showClock: false })).status).toBe(200);
    expect(await storedSettings(userId)).toEqual({ showClock: false });

    await ctx.db.execute(sql`drop trigger lose_update on users`);
    await ctx.db.execute(sql`drop function lose_update`);
    await ctx.db.execute(sql`drop sequence update_tries`);
    await loseUpdates(3);
    expect((await post(token, { showClock: true })).status).toBe(500);
    expect(await storedSettings(userId)).toEqual({ showClock: false });
  });

  const longGroups = (name: string) =>
    Object.fromEntries(
      Array.from({ length: 20 }, (_, index) => [
        `${name}${String(index)}`,
        { first: "x".repeat(32), second: "y".repeat(32), third: true },
      ]),
    );

  it.each([
    ["characters", longGroups("stored"), longGroups("incoming")],
    [
      "keys",
      Object.fromEntries(
        Array.from({ length: 40 }, (_, index) => [`k${String(index)}`, true]),
      ),
      { incoming: true },
    ],
  ])(
    "T-API-S1243: when the merge holds too many %s, the write is stored alone",
    async (_what, settings, incoming) => {
      const { token, userId } = await stored(settings);
      expect((await post(token, incoming)).status).toBe(200);
      expect(await storedSettings(userId)).toEqual(incoming);
    },
  );

  it.each([[[1, 2]], [{ "bad key": true }], ["text"]])(
    "T-API-S1244: a stored %j is replaced, not merged",
    async (settings) => {
      const { token, userId } = await stored(settings);
      expect((await post(token, { showClock: false })).status).toBe(200);
      expect(await storedSettings(userId)).toEqual({ showClock: false });
    },
  );

  it("T-API-S1245: an account deleted between the session check and the write is not tried again", async () => {
    await expect(
      writeGameSettings(ctx.db, "0f8fad5b-d9cb-469f-a165-70867728950e", {
        showClock: false,
      }),
    ).resolves.toBeUndefined();
  });
});
