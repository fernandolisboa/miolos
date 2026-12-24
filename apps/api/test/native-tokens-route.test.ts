import type { NativePushPlatform } from "@miolos/core";
import { sessions, sql, users } from "@miolos/db";
import { createTestDb } from "@miolos/db/testing";
import { nativePushTokens } from "@miolos/db/user";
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

import * as route from "../app/push/native-tokens/route";
import { PUSH_SUBSCRIPTION_CEILING } from "../src/push/service";
import { generateSessionToken, hashSessionToken } from "../src/session/token";
import {
  POSTHOG_INGESTION_URL,
  telemetrySettled,
} from "../src/telemetry/capture";
import { stubNativeKeys } from "./native-push-helpers";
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
  stubNativeKeys();
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});

afterAll(async () => {
  await ctx.close();
});

type Session = { bearer: string; userId: string };

async function createSession(): Promise<Session> {
  const [user] = await ctx.db.insert(users).values({}).returning();
  if (!user) {
    throw new Error("users insert returned no row");
  }
  const bearer = generateSessionToken();
  await ctx.db
    .insert(sessions)
    .values({ tokenHash: await hashSessionToken(bearer), userId: user.id });
  return { bearer, userId: user.id };
}

const IOS = { platform: "ios", token: "0af9" } as const;
const ANDROID = { platform: "android", token: "dQw4:APA91b_x-Y" } as const;

function call(
  method: "POST" | "DELETE",
  body: unknown,
  { bearer }: { bearer?: string } = {},
  headers: Record<string, string> = {},
): Promise<Response> {
  const merged = new Headers({ "content-type": "application/json" });
  if (bearer !== undefined) {
    merged.set("authorization", `Bearer ${bearer}`);
  }
  for (const [name, value] of Object.entries(headers)) {
    merged.set(name, value);
  }
  return route[method](
    new NextRequest("http://localhost:3001/push/native-tokens", {
      method,
      headers: merged,
      body: typeof body === "string" ? body : JSON.stringify(body),
    }),
  );
}

async function stored() {
  return ctx.db.select().from(nativePushTokens).orderBy(nativePushTokens.token);
}

describe("POST /push/native-tokens (#480, ADR-0170)", () => {
  it("T-API-S500: a phone registers with no CORS grant; registering again keeps one row and its created_at; another account takes the token over with a fresh created_at", async () => {
    const first = await createSession();
    for (const body of [IOS, ANDROID]) {
      const response = await call("POST", body, first);
      expect(response.status).toBe(200);
      expect(await response.json()).toEqual({ subscribed: true });
      expect(response.headers.get("access-control-allow-origin")).toBeNull();
    }
    expect(await stored()).toMatchObject([
      { ...IOS, userId: first.userId },
      { ...ANDROID, userId: first.userId },
    ]);

    await ctx.db.execute(
      sql`update native_push_tokens set created_at = now() - interval '1 day'`,
    );
    const aged = await stored();
    expect((await call("POST", IOS, first)).status).toBe(200);
    expect(await stored()).toEqual(aged);

    const second = await createSession();
    expect((await call("POST", IOS, second)).status).toBe(200);
    const [moved, untouched] = await stored();
    expect(moved).toMatchObject({ ...IOS, userId: second.userId });
    expect(moved?.createdAt.getTime()).toBeGreaterThan(
      aged[0]?.createdAt.getTime() ?? Infinity,
    );
    expect(untouched).toEqual(aged[1]);
  });

  it("T-API-S501: 400, 401, 403 and 415 on both verbs store and remove nothing; the bearer and the cookie both work; there is no preflight", async () => {
    const session = await createSession();
    await call("POST", IOS, session);
    const before = await stored();

    for (const method of ["POST", "DELETE"] as const) {
      const refusals: [number, Promise<Response>][] = [
        [400, call(method, "{", session)],
        [400, call(method, { ...IOS, extra: 1 }, session)],
        [400, call(method, { ...IOS, token: "../x" }, session)],
        [400, call(method, { ...ANDROID, platform: "ios" }, session)],
        [401, call(method, IOS)],
        [401, call(method, IOS, { bearer: generateSessionToken() })],
        [403, call(method, IOS, session, { "sec-fetch-site": "cross-site" })],
        [403, call(method, IOS, session, { origin: "https://evil.example" })],
        [415, call(method, IOS, session, { "content-type": "text/plain" })],
      ];
      for (const [status, response] of refusals) {
        expect((await response).status, method).toBe(status);
      }
    }
    expect(await stored()).toEqual(before);

    const cookie = jsonHeaders(session.bearer).get("cookie") ?? "";
    expect((await call("POST", ANDROID, {}, { cookie })).status).toBe(200);
    expect(await stored()).toHaveLength(2);

    expect(Object.keys(route).sort()).toEqual(["DELETE", "POST", "dynamic"]);
  });

  it("T-API-S502: a platform with no key answers 503 and stores nothing, while the other one registers", async () => {
    const session = await createSession();
    const off: [NativePushPlatform, string][] = [
      ["ios", "APNS_KEY_ID"],
      ["ios", "APNS_TEAM_ID"],
      ["ios", "APNS_PRIVATE_KEY"],
      ["android", "FCM_SERVICE_ACCOUNT"],
    ];
    for (const [platform, missing] of off) {
      await ctx.db.delete(nativePushTokens);
      stubNativeKeys();
      vi.stubEnv(missing, undefined);
      const [refused, allowed] =
        platform === "ios" ? [IOS, ANDROID] : [ANDROID, IOS];

      const response = await call("POST", refused, session);
      expect(response.status, missing).toBe(503);
      expect(await response.json()).toEqual({ error: "push-not-configured" });
      expect((await call("POST", allowed, session)).status).toBe(200);
      expect(await stored()).toMatchObject([allowed]);
    }
  });

  it("T-API-S503: the ceiling counts both platforms together and web subscriptions apart; over it 429 and nothing stored, a known token still registers, and a full account cannot take a token over", async () => {
    const session = await createSession();
    await ctx.db.execute(sql`
      insert into push_subscriptions (endpoint, user_id, p256dh, auth)
      select 'https://push.example.org/' || n, ${session.userId}::uuid, 'p', 'a'
        from generate_series(1, ${PUSH_SUBSCRIPTION_CEILING}::int) n
    `);
    for (let n = 1; n < PUSH_SUBSCRIPTION_CEILING; n += 1) {
      const body = { platform: "ios", token: `a${n}` };
      expect((await call("POST", body, session)).status).toBe(200);
    }
    expect((await call("POST", ANDROID, session)).status).toBe(200);

    const full = await stored();
    expect(full).toHaveLength(PUSH_SUBSCRIPTION_CEILING);
    const other = await createSession();
    const theirs = { platform: "ios", token: "bb" };
    expect((await call("POST", theirs, other)).status).toBe(200);

    for (const body of [IOS, theirs]) {
      const response = await call("POST", body, session);
      expect(response.status).toBe(429);
      expect(await response.json()).toEqual({ error: "too-many-requests" });
    }
    expect((await call("POST", ANDROID, session)).status).toBe(200);
    expect((await stored()).filter((row) => row.token !== "bb")).toEqual(full);
    expect(await stored()).toContainEqual(
      expect.objectContaining({ ...theirs, userId: other.userId }),
    );
  });
});

describe("DELETE /push/native-tokens (#480, ADR-0170)", () => {
  it("T-API-S504: removes the caller's own token only, answers the same when it is already gone, and works with no keys", async () => {
    const owner = await createSession();
    const stranger = await createSession();
    await call("POST", IOS, owner);
    await call("POST", ANDROID, owner);
    for (const name of [
      "APNS_KEY_ID",
      "APNS_TEAM_ID",
      "APNS_PRIVATE_KEY",
      "FCM_SERVICE_ACCOUNT",
    ]) {
      vi.stubEnv(name, undefined);
    }

    const remove = async (session: Session) => {
      const response = await call("DELETE", IOS, session);
      expect(response.status).toBe(200);
      expect(await response.json()).toEqual({ removed: true });
      expect(response.headers.get("access-control-allow-origin")).toBeNull();
      return (await stored()).map((row) => row.token);
    };
    expect(await remove(stranger)).toEqual([IOS.token, ANDROID.token]);
    expect(await remove(owner)).toEqual([ANDROID.token]);
    expect(await remove(owner)).toEqual([ANDROID.token]);
  });
});

describe("notification_opt_in for a phone (#480, ADR-0069, ADR-0170)", () => {
  it("T-API-S505: the first registration fires it once with no properties, and a repeat, a refusal and a removal are silent", async () => {
    vi.stubEnv("POSTHOG_KEY", "phc_test_key");
    const fetchMock = vi.fn<
      (url: string, init: { body: string }) => Promise<Response>
    >(() => Promise.resolve(new Response("{}")));
    vi.stubGlobal("fetch", fetchMock);
    const session = await createSession();

    await call("POST", IOS, session);
    await call("POST", IOS, session);
    await call("POST", { ...IOS, token: "x" }, session);
    await call("DELETE", IOS, session);
    await telemetrySettled();

    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [url, init] = fetchMock.mock.calls[0] ?? [];
    expect(url).toBe(POSTHOG_INGESTION_URL);
    expect(JSON.parse(init?.body ?? "")).toEqual({
      api_key: "phc_test_key",
      event: "notification_opt_in",
      distinct_id: session.userId,
      properties: { $process_person_profile: false, $geoip_disable: true },
    });
  });
});
