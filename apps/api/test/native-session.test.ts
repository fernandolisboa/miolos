import {
  accountStateResponseSchema,
  completionResponseSchema,
  dayResponseSchema,
  isoWeekdayOf,
  nativeAttachConfirmResponseSchema,
  nativeSessionResponseSchema,
  streakResponseSchema,
} from "@miolos/core";
import { eq, sessions, sql, users } from "@miolos/db";
import {
  insertDailyPuzzle,
  todaySaoPaulo,
  upsertAdminMember,
} from "@miolos/db/publishing";
import { createTestDb } from "@miolos/db/testing";
import { attachTokens, completions } from "@miolos/db/user";
import { isWeekday } from "@miolos/games";
import { generateBinairo } from "@miolos/games/binairo";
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

import { GET as accountStateGet } from "../app/account/state/route";
import { POST as confirmPost } from "../app/attach/confirm/route";
import { POST as dismissPost } from "../app/attach/dismiss/route";
import { POST as completionsPost } from "../app/completions/route";
import { GET as dayGet } from "../app/day/route";
import * as nativeRoute from "../app/session/native/route";
import { POST as sessionPost } from "../app/session/route";
import { GET as streakGet } from "../app/streak/route";
import { POST as telemetryPost } from "../app/telemetry/route";
import { SESSION_COOKIE_NAME } from "../src/session/cookie";
import { requireUserId } from "../src/session/service";
import { generateSessionToken, hashSessionToken } from "../src/session/token";
import { telemetrySettled } from "../src/telemetry/capture";
import { apiSources } from "./api-sources";

type Handler = (request: NextRequest) => Response | Promise<Response>;
type Session = { token: string; userId: string };

const APP = new URL("../app/", import.meta.url);
const WEB = "https://miolos.app";
const EMAIL = "jogadora@example.com";
const CORS_GRANT = "access-control-allow-origin";

let ctx: Awaited<ReturnType<typeof createTestDb>>;

vi.mock("../src/db", () => ({
  getDb: () => ctx.db,
}));

async function loadRoutes(): Promise<Map<string, Record<string, Handler>>> {
  const routes = new Map<string, Record<string, Handler>>();
  for (const name of (await apiSources("app")).keys()) {
    const exported = (await import(new URL(name, APP).href)) as Record<
      string,
      unknown
    >;
    routes.set(
      `/${name}`.slice(0, -"/route.ts".length),
      Object.fromEntries(
        Object.entries(exported).filter(
          (entry): entry is [string, Handler] => typeof entry[1] === "function",
        ),
      ),
    );
  }
  return routes;
}

const routes = await loadRoutes();

beforeAll(async () => {
  ctx = await createTestDb();
}, 30_000);

beforeEach(async () => {
  await ctx.db.execute(
    sql`truncate table users, daily_puzzles, admin_users, remote_config cascade`,
  );
  vi.stubEnv("WEB_ORIGIN", WEB);
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
});

afterAll(async () => {
  await ctx.close();
});

async function createSession(email?: string): Promise<Session> {
  const [user] = await ctx.db
    .insert(users)
    .values(email === undefined ? {} : { email, emailVerifiedAt: new Date() })
    .returning();
  if (!user) {
    throw new Error("users insert returned no row");
  }
  const token = generateSessionToken();
  await ctx.db
    .insert(sessions)
    .values({ tokenHash: await hashSessionToken(token), userId: user.id });
  return { token, userId: user.id };
}

function request(
  path: string,
  init: {
    method?: string;
    authorization?: string;
    bearer?: string;
    cookie?: string;
    headers?: Record<string, string>;
    body?: unknown;
  } = {},
): NextRequest {
  const headers = new Headers(init.headers);
  const authorization =
    init.bearer === undefined ? init.authorization : `Bearer ${init.bearer}`;
  if (authorization !== undefined) {
    headers.set("authorization", authorization);
  }
  if (init.cookie !== undefined) {
    headers.set("cookie", `${SESSION_COOKIE_NAME}=${init.cookie}`);
  }
  if (init.body !== undefined) {
    headers.set("content-type", "application/json");
  }
  return new NextRequest(`http://localhost:3001${path}`, {
    method: init.method ?? (init.body === undefined ? "GET" : "POST"),
    headers,
    body: init.body === undefined ? undefined : JSON.stringify(init.body),
  });
}

async function mintNative(
  init: Parameters<typeof request>[1] = {},
): Promise<Session> {
  const response = await nativeRoute.POST(
    request("/session/native", { method: "POST", ...init }),
  );
  expect(response.status).toBe(200);
  const body = nativeSessionResponseSchema.parse(await response.json());
  expect(body.created).toBe(true);
  return { token: body.sessionToken, userId: body.userId };
}

async function expectNoSession(response: Response): Promise<void> {
  expect(response.status).toBe(401);
  expect(await response.json()).toEqual({ error: "no-session" });
  expect(response.headers.get("set-cookie")).toBeNull();
}

describe("a session carried as a bearer token (#475, ADR-0166)", () => {
  it("T-API-S410: an app mints, reads the day, completes a daily and reads its streak with the bearer alone, as one user", async () => {
    const today = await todaySaoPaulo(ctx.db);
    const weekday = isoWeekdayOf(today);
    if (!isWeekday(weekday)) {
      throw new Error(`unreachable: bad weekday for ${today}`);
    }
    const content = generateBinairo({ seed: 7, weekday });
    await insertDailyPuzzle(ctx.db, {
      game: "binairo",
      date: today,
      seed: 7,
      content,
    });

    const { token: bearer, userId } = await mintNative();
    await expectNoSession(
      await dayGet(request("/day", { bearer: generateSessionToken() })),
    );

    const before = await dayGet(request("/day", { bearer }));
    expect(
      dayResponseSchema.parse(await before.json()).games.binairo.status,
    ).toBe("pending");

    const completed = await completionsPost(
      request("/completions", {
        bearer,
        body: {
          game: "binairo",
          date: today,
          grid: content.solution,
          elapsedMs: 61_000,
          hintsUsed: 0,
        },
      }),
    );
    expect(completed.status).toBe(200);
    completionResponseSchema.parse(await completed.json());

    const after = await dayGet(request("/day", { bearer }));
    expect(
      dayResponseSchema.parse(await after.json()).games.binairo.status,
    ).toBe("completed");
    const streak = await streakGet(request("/streak", { bearer }));
    expect(streakResponseSchema.parse(await streak.json())).toEqual({
      date: today,
      streak: 1,
      todayCounts: true,
    });

    const rows = await ctx.db.select().from(completions);
    expect(rows.map((row) => row.userId)).toEqual([userId]);
    expect(await ctx.db.select().from(users)).toHaveLength(1);
  });

  it("T-API-S411: POST /session/native always mints, and the token travels in the body only — no cookie, no CORS grant, no-store, no preflight, and 403 cross-site", async () => {
    const existing = await createSession();
    const response = await nativeRoute.POST(
      request("/session/native", {
        method: "POST",
        bearer: existing.token,
        cookie: existing.token,
      }),
    );
    expect(response.status).toBe(200);
    expect(response.headers.get("set-cookie")).toBeNull();
    expect(response.headers.get(CORS_GRANT)).toBeNull();
    expect(response.headers.get("cache-control")).toBe("no-store");

    const text = await response.text();
    const body = nativeSessionResponseSchema.parse(JSON.parse(text));
    expect(text.split(body.sessionToken)).toHaveLength(2);
    expect(body.created).toBe(true);
    expect(body.userId).not.toBe(existing.userId);
    const stored = await ctx.db
      .select()
      .from(sessions)
      .where(eq(sessions.userId, body.userId));
    expect(stored.map((row) => row.tokenHash)).toEqual([
      await hashSessionToken(body.sessionToken),
    ]);

    expect(Object.keys(nativeRoute).sort()).toEqual([
      "DELETE",
      "POST",
      "dynamic",
    ]);

    for (const [name, value] of [
      ["sec-fetch-site", "cross-site"],
      ["origin", "https://evil.example"],
    ] as const) {
      const refused = await nativeRoute.POST(
        request("/session/native", {
          method: "POST",
          headers: { [name]: value },
        }),
      );
      expect(refused.status).toBe(403);
      expect(await refused.text()).toBe("");
    }
    expect(await ctx.db.select().from(users)).toHaveLength(2);
    expect(await ctx.db.select().from(sessions)).toHaveLength(2);
  });

  it("T-API-S412: POST /session resolves a known bearer in any scheme case without a cookie, and refuses an unknown or malformed one without minting, even beside a valid cookie", async () => {
    const { token, userId } = await createSession();
    for (const authorization of [`Bearer ${token}`, `bearer ${token}`]) {
      const known = await sessionPost(
        request("/session", { method: "POST", authorization }),
      );
      expect(known.status, authorization).toBe(200);
      expect(await known.json()).toEqual({ userId, created: false });
      expect(known.headers.get("set-cookie")).toBeNull();
    }

    for (const authorization of [
      `Bearer ${generateSessionToken()}`,
      `Basic ${token}`,
      token,
      `Bearer ${token} ${token}`,
      "Bearer",
      "",
    ]) {
      for (const cookie of [undefined, token]) {
        await expectNoSession(
          await sessionPost(
            request("/session", { method: "POST", authorization, cookie }),
          ),
        );
      }
    }
    expect(await ctx.db.select().from(users)).toHaveLength(1);
    expect(await ctx.db.select().from(sessions)).toHaveLength(1);
  });

  it("T-API-S413: the header beats the cookie on a read, a write, /session and /telemetry, and an unknown bearer never falls back to a valid cookie", async () => {
    const fetchMock = vi.fn<
      (url: string, init: { body: string }) => Promise<Response>
    >(() => Promise.resolve(new Response("{}")));
    vi.stubGlobal("fetch", fetchMock);
    vi.stubEnv("POSTHOG_KEY", "phc_test_key");

    const app = await createSession(EMAIL);
    const browser = await createSession("navegador@example.com");
    const both = { bearer: app.token, cookie: browser.token };
    const stale = { bearer: generateSessionToken(), cookie: browser.token };
    const started = {
      event: "puzzle_started",
      properties: { game: "binairo", date: await todaySaoPaulo(ctx.db) },
    };

    const read = await accountStateGet(request("/account/state", both));
    expect(accountStateResponseSchema.parse(await read.json()).email).toBe(
      EMAIL,
    );
    await expectNoSession(
      await accountStateGet(request("/account/state", stale)),
    );

    await expectNoSession(
      await dismissPost(request("/attach/dismiss", { ...stale, body: {} })),
    );
    const write = await dismissPost(
      request("/attach/dismiss", { ...both, body: {} }),
    );
    expect(write.status).toBe(200);
    const dismissed = (await ctx.db.select().from(users)).filter(
      (user) => user.attachPromptDismissedAt !== null,
    );
    expect(dismissed.map((user) => user.id)).toEqual([app.userId]);

    const resolved = await sessionPost(
      request("/session", { method: "POST", ...both }),
    );
    expect(await resolved.json()).toEqual({
      userId: app.userId,
      created: false,
    });
    await expectNoSession(
      await sessionPost(request("/session", { method: "POST", ...stale })),
    );

    for (const carriers of [stale, both]) {
      const relayed = await telemetryPost(
        request("/telemetry", { ...carriers, body: started }),
      );
      expect(relayed.status).toBe(204);
    }
    await telemetrySettled();
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(JSON.parse(fetchMock.mock.calls[0]?.[1].body ?? "")).toMatchObject({
      distinct_id: app.userId,
    });
  });

  it("T-API-S414: the web's POST /session body has exactly userId and created, on a mint and on a resolve", async () => {
    const minted = await sessionPost(request("/session", { method: "POST" }));
    const token = /miolos_session=([^;]+)/.exec(
      minted.headers.get("set-cookie") ?? "",
    )?.[1];
    expect(token).toBeDefined();
    const resolved = await sessionPost(
      request("/session", { method: "POST", cookie: token }),
    );

    for (const response of [minted, resolved]) {
      expect(response.status).toBe(200);
      expect(Object.keys((await response.json()) as object).sort()).toEqual([
        "created",
        "userId",
      ]);
    }
  });

  it("T-API-S415: no preflight grants the Authorization header, on any route that answers OPTIONS", async () => {
    const preflights = [...routes].filter(([, route]) => route["OPTIONS"]);
    expect(preflights.length).toBeGreaterThanOrEqual(18);
    for (const [path, route] of preflights) {
      const response = await route["OPTIONS"]?.(
        request(path, {
          method: "OPTIONS",
          headers: {
            origin: WEB,
            "access-control-request-method": "POST",
            "access-control-request-headers": "authorization,content-type",
          },
        }),
      );
      expect(response?.headers.get("access-control-allow-headers"), path).toBe(
        "Content-Type",
      );
    }
  });

  it("T-API-S416: every /admin route and method refuses a superuser's bearer, alone or beside a valid cookie, and accepts the cookie alone", async () => {
    vi.spyOn(console, "info").mockImplementation(() => undefined);
    const bodies: Record<string, unknown> = {
      "GET /admin/state": undefined,
      "POST /admin/config": { key: "bufferDepth", value: 9 },
      "POST /admin/members": { email: "nova@example.com", role: "admin" },
      "DELETE /admin/members": { email: "nova@example.com" },
    };
    const endpoints = [...routes]
      .filter(([path]) => /^\/admin(\/|$)/.test(path))
      .flatMap(([path, route]) =>
        Object.entries(route)
          .filter(([method]) => method !== "OPTIONS")
          .map(([method, handler]) => ({ path, method, handler })),
      );
    expect(
      endpoints.map(({ path, method }) => `${method} ${path}`).sort(),
    ).toEqual(Object.keys(bodies).sort());

    await upsertAdminMember(ctx.db, EMAIL, "superuser");
    const { token } = await createSession(EMAIL);
    for (const { path, method, handler } of endpoints) {
      const init = { method, body: bodies[`${method} ${path}`] };
      await expectNoSession(
        await handler(request(path, { ...init, bearer: token })),
      );
      await expectNoSession(
        await handler(request(path, { ...init, bearer: token, cookie: token })),
      );
      const allowed = await handler(request(path, { ...init, cookie: token }));
      expect(allowed.status, `${method} ${path}`).toBe(200);
    }
  });
});

describe("POST /attach/confirm with a bearer (#475, ADR-0166)", () => {
  async function linkFor(userId: string): Promise<string> {
    const raw = generateSessionToken();
    await ctx.db.insert(attachTokens).values({
      tokenHash: await hashSessionToken(raw),
      userId,
      email: EMAIL,
    });
    return raw;
  }

  function confirm(link: string, bearer: string): Promise<Response> {
    return confirmPost(
      request("/attach/confirm", { bearer, body: { token: link } }),
    );
  }

  async function confirmed(response: Response) {
    expect(response.status).toBe(200);
    expect(response.headers.get("set-cookie")).toBeNull();
    expect(response.headers.get(CORS_GRANT)).toBeNull();
    expect(response.headers.get("cache-control")).toBe("no-store");
    return nativeAttachConfirmResponseSchema.parse(await response.json());
  }

  it("T-API-S417: the fresh token comes in the body, with and without a merge; a dead bearer is 401 before the link is claimed; the bearer never joins the merge", async () => {
    const requester = await createSession();
    const link = await linkFor(requester.userId);
    await expectNoSession(await confirm(link, generateSessionToken()));
    expect(await ctx.db.select().from(attachTokens)).toHaveLength(1);

    const bystander = await mintNative();
    const attached = await confirmed(await confirm(link, bystander.token));
    expect(attached.merged).toBe(false);
    expect(await requireUserId(ctx.db, attached.sessionToken)).toBe(
      requester.userId,
    );
    expect(await requireUserId(ctx.db, bystander.token)).toBe(bystander.userId);

    const device = await mintNative();
    const merged = await confirmed(
      await confirm(await linkFor(device.userId), device.token),
    );
    expect(merged.merged).toBe(true);
    expect(await requireUserId(ctx.db, merged.sessionToken)).toBe(
      requester.userId,
    );
    expect(await requireUserId(ctx.db, device.token)).toBeUndefined();
    expect(await requireUserId(ctx.db, bystander.token)).toBe(bystander.userId);
  });

  it("T-API-S894: an app that confirms its own link leaves with the fresh token and its old one ends; with Google linked, its bearer is the proof", async () => {
    const app = await mintNative();
    await ctx.db
      .update(users)
      .set({ googleId: "sub-1" })
      .where(eq(users.id, app.userId));
    const attached = await confirmed(
      await confirm(await linkFor(app.userId), app.token),
    );
    expect(attached.merged).toBe(false);
    expect(await requireUserId(ctx.db, attached.sessionToken)).toBe(app.userId);
    expect(await requireUserId(ctx.db, app.token)).toBeUndefined();
  });
});

describe("one reader of the session (#475, ADR-0166)", () => {
  it("T-API-S418: only the cookie module, presented.ts and the Google callback touch the session cookie or the request's cookies", async () => {
    const sources = [
      ...[...(await apiSources("app"))].map(([n, s]) => [`app/${n}`, s]),
      ...[...(await apiSources("src"))].map(([n, s]) => [`src/${n}`, s]),
    ] as [string, string][];
    const readers = sources
      .filter(([, source]) =>
        /SESSION_COOKIE_NAME|miolos_session|\.cookies\b|next\/headers|\.get\("cookie"\)/.test(
          source,
        ),
      )
      .map(([name]) => name);
    expect(readers).toEqual([
      "app/auth/google/callback/route.ts",
      "src/session/cookie.ts",
      "src/session/presented.ts",
    ]);
  });
});
