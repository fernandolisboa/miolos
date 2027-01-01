import { cronNotifyResponseSchema, type PushNudgePayload } from "@miolos/core";
import { pushSubscriptions, sql, users } from "@miolos/db";
import {
  attachTokens,
  nativePushTokens,
  notificationSends,
} from "@miolos/db/user";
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

import { GET } from "../app/cron/notify/route";
import type { ReminderSend } from "../src/email/transport";
import { runNotifyTick } from "../src/notify/dispatcher";
import { openNativeSenders } from "../src/notify/native";
import type { NudgeSend, SendResult } from "../src/notify/transport";
import { stubNativeKeys } from "./native-push-helpers";

let ctx: Awaited<ReturnType<typeof createTestDb>>;

const getDbCalls = { count: 0 };
vi.mock("../src/db", () => ({
  getDb: () => {
    getDbCalls.count += 1;
    return ctx.db;
  },
}));

vi.mock("../src/notify/native", async (importOriginal) => {
  const original =
    await importOriginal<typeof import("../src/notify/native")>();
  return { openNativeSenders: vi.fn(original.openNativeSenders) };
});

const SECRET = "test-cron-secret";

beforeAll(async () => {
  ctx = await createTestDb();
}, 30_000);

beforeEach(async () => {
  await ctx.db.execute(sql`truncate table users, attach_tokens cascade`);
  getDbCalls.count = 0;
  vi.mocked(openNativeSenders).mockClear();
  vi.stubEnv("CRON_SECRET", SECRET);
  vi.stubEnv("VAPID_PUBLIC_KEY", "BTestPublicKey");
  vi.stubEnv("VAPID_PRIVATE_KEY", "test-private-key");
  vi.stubEnv("VAPID_SUBJECT", "mailto:miolos@filx.app");
  vi.stubEnv("RESEND_API_KEY", "re_test_key");
  vi.stubEnv("WEB_ORIGIN", "https://miolos.app");
});

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

afterAll(async () => {
  await ctx.close();
});

function notifyRequest(authorization?: string): NextRequest {
  const headers = new Headers();
  if (authorization !== undefined) {
    headers.set("authorization", authorization);
  }
  return new NextRequest("http://localhost:3001/cron/notify", {
    headers,
  });
}

async function createUser(): Promise<string> {
  const inserted = await ctx.db.insert(users).values({}).returning();
  const user = inserted[0];
  if (!user) {
    throw new Error("users insert returned no row");
  }
  return user.id;
}

let endpointCounter = 0;

async function subscribe(userId: string): Promise<string> {
  endpointCounter += 1;
  const endpoint = `https://push.example.org/send/${endpointCounter}`;
  await ctx.db
    .insert(pushSubscriptions)
    .values({ endpoint, userId, p256dh: "p", auth: "a" });
  return endpoint;
}

async function insertCompletion(init: {
  userId: string;
  date: string;
  hour: number;
  game?: string;
}): Promise<void> {
  const hh = String(init.hour).padStart(2, "0");
  await ctx.db.execute(sql`
    insert into completions
      (user_id, game, date, completed_at, outcome, elapsed_ms, hints_used, guesses, on_time)
    values
      (${init.userId}::uuid, ${init.game ?? "binairo"}::text, ${init.date}::date,
       ${`${init.date} ${hh}:00:00-03`}::timestamptz, 'won', 1000, 0, null, true)
  `);
}

async function createEmailCandidate(
  email = "ana@example.org",
): Promise<string> {
  const inserted = await ctx.db
    .insert(users)
    .values({
      email,
      emailVerifiedAt: new Date(0),
      reminderConsentAt: new Date(0),
    })
    .returning();
  const userId = inserted[0]?.id ?? "";
  await ctx.db.execute(sql`
    insert into completions
      (user_id, game, date, completed_at, outcome, elapsed_ms, hints_used, guesses, on_time)
    select ${userId}::uuid, 'binairo',
           ((now() - interval '1 day') at time zone 'America/Sao_Paulo')::date,
           now() - interval '1 day', 'won', 1000, 0, null, true
  `);
  return userId;
}

async function ledgerRows(): Promise<unknown[]> {
  return ctx.db.select().from(notificationSends);
}

const NO_EMAIL = { candidates: 0, claimed: 0, sent: 0, failed: 0 };

const noEmail: ReminderSend = () => {
  throw new Error("no email candidate is seeded in this suite");
};

const TODAY = "2026-08-20";
const HOUR = 20;

function daysBack(n: number): string {
  return `2026-08-${String(20 - n).padStart(2, "0")}`;
}

function fakeSend(
  script: (subscription: { endpoint: string }) => SendResult = () => "sent",
): {
  send: NudgeSend;
  calls: { endpoint: string; payload: PushNudgePayload }[];
} {
  const calls: { endpoint: string; payload: PushNudgePayload }[] = [];
  const send: NudgeSend = (subscription, payload) => {
    calls.push({ endpoint: subscription.endpoint, payload });
    return Promise.resolve(script(subscription));
  };
  return { send, calls };
}

describe("the cron gate compares in constant time (ADR-0022, ADR-0064 §8)", () => {
  it("hashes both sides and uses timingSafeEqual, never ===", async () => {
    const { readFile } = await import("node:fs/promises");
    const source = await readFile(
      new URL("../src/cron/auth.ts", import.meta.url),
      "utf8",
    );
    // The RETURN, not the imports: leaving `timingSafeEqual` imported and
    // both digests computed as dead code satisfies a `toContain`, and
    // equality is symmetric so no behavioural test can catch the swap.
    expect(source).toMatch(/return timingSafeEqual\(received, expected\);/);
    expect(source).toContain(
      'const received = createHash("sha256").update(authorizationHeader)',
    );
    expect(source).toContain('const expected = createHash("sha256")');
    // 11 lines with no legitimate `===`, so banning the class is exact.
    expect(source).not.toContain("===");
  });
});

describe("the tick's scheduler (#32, ADR-0163)", () => {
  it("T-API-S390: vercel.json calls the route every hour, on the GET Vercel cron sends", async () => {
    const { readFile } = await import("node:fs/promises");
    const config: unknown = JSON.parse(
      await readFile(new URL("../vercel.json", import.meta.url), "utf8"),
    );
    expect(config).toMatchObject({
      crons: expect.arrayContaining([
        { path: "/cron/notify", schedule: "0 * * * *" },
      ]) as unknown,
    });

    const route = await import("../app/cron/notify/route");
    expect(Object.keys(route).sort()).toEqual(["GET", "dynamic"]);
    expect(route.dynamic).toBe("force-dynamic");
  });
});

describe("GET /cron/notify — auth (plan 014 D15, the shared extraction)", () => {
  it("T-API-S142: unset CRON_SECRET → 401 even with a bearer; a missing and a mismatched bearer → 401 — and no tick runs", async () => {
    vi.stubEnv("CRON_SECRET", undefined);
    expect((await GET(notifyRequest(`Bearer ${SECRET}`))).status).toBe(401);

    vi.stubEnv("CRON_SECRET", SECRET);
    expect((await GET(notifyRequest())).status).toBe(401);
    expect((await GET(notifyRequest("Bearer wrong"))).status).toBe(401);

    expect(getDbCalls.count).toBe(0);
  });
});

describe("GET /cron/notify — dormancy (the isPushConfigured triple)", () => {
  it("T-API-S143: any VAPID var unset → 503 before the tick opens a sender or claims a send", async () => {
    for (const missing of [
      "VAPID_PUBLIC_KEY",
      "VAPID_PRIVATE_KEY",
      "VAPID_SUBJECT",
    ]) {
      vi.stubEnv(missing, undefined);
      const response = await GET(notifyRequest(`Bearer ${SECRET}`));
      expect(response.status, missing).toBe(503);
      vi.stubEnv(missing, "restored");
    }

    expect(openNativeSenders).not.toHaveBeenCalled();
    expect(await ledgerRows()).toHaveLength(0);
  });
});

describe("GET /cron/notify — the email arm is required too (#199, ADR-0083)", () => {
  it("T-API-S194: RESEND_API_KEY or WEB_ORIGIN unset → 503 before the tick opens a sender or claims a send, even with VAPID configured", async () => {
    for (const missing of ["RESEND_API_KEY", "WEB_ORIGIN"]) {
      vi.stubEnv(missing, undefined);
      const response = await GET(notifyRequest(`Bearer ${SECRET}`));
      expect(response.status, missing).toBe(503);
      vi.stubEnv(missing, "restored");
    }

    expect(openNativeSenders).not.toHaveBeenCalled();
    expect(await ledgerRows()).toHaveLength(0);
  });
});

describe("GET /cron/notify — the sweep of old sign-in requests (ADR-0203)", () => {
  async function askedAgo(interval: string): Promise<void> {
    await ctx.db.execute(sql`
      insert into attach_tokens (token_hash, email, created_at)
      values (${interval}, 'ana@example.org', now() - ${interval}::interval)
    `);
  }

  const kept = async () =>
    (await ctx.db.select().from(attachTokens)).map((row) => row.tokenHash);

  it("T-API-S1280: a request older than an hour goes even while the reminder is dormant, a newer one stays, and nobody else can sweep", async () => {
    await askedAgo("61 minutes");
    await askedAgo("59 minutes");
    vi.stubEnv("VAPID_PUBLIC_KEY", undefined);

    expect((await GET(notifyRequest("Bearer wrong"))).status).toBe(401);
    expect(await kept()).toHaveLength(2);

    expect((await GET(notifyRequest(`Bearer ${SECRET}`))).status).toBe(503);
    expect(await kept()).toEqual(["59 minutes"]);
  });

  it("T-API-S1280a: a sweep that fails is logged and the tick still runs", async () => {
    await createEmailCandidate();
    vi.stubGlobal("fetch", () => Promise.resolve(new Response(null)));
    vi.spyOn(console, "log").mockImplementation(() => {});
    const errorSpy = vi.spyOn(console, "error").mockImplementation(() => {});
    vi.spyOn(ctx.db, "delete").mockImplementationOnce(() => {
      throw new Error("connection reset");
    });

    const response = await GET(notifyRequest(`Bearer ${SECRET}`));
    expect(response.status).toBe(200);
    const body = cronNotifyResponseSchema.parse(await response.json());
    expect(body.email.sent).toBe(1);
    expect(errorSpy).toHaveBeenCalledWith(
      "cron notify: old sign-in requests were not swept",
      expect.any(Error),
    );
  });
});

describe("GET /cron/notify — the route wires the real Resend transport (#199)", () => {
  it("T-API-S195: an email candidate at the DB clock's hour gets one POST to Resend, and the body counts it", async () => {
    await createEmailCandidate();

    const posted: string[] = [];
    vi.stubGlobal("fetch", (url: string) => {
      posted.push(url);
      return Promise.resolve(new Response(null, { status: 200 }));
    });
    vi.spyOn(console, "log").mockImplementation(() => {});

    const response = await GET(notifyRequest(`Bearer ${SECRET}`));
    const body = cronNotifyResponseSchema.parse(await response.json());

    expect(body.email).toEqual({
      candidates: 1,
      claimed: 1,
      sent: 1,
      failed: 0,
    });
    expect(posted).toEqual(["https://api.resend.com/emails"]);
  });
});

describe("runNotifyTick — the tick seam (ADR-0064 decisions 6/7, ADR-0068)", () => {
  it("T-API-S144: the claim lands BEFORE the transport is invoked, and the payload carries computeStreak's exact number in the §4.8 pt-BR copy — n≥2 and n=1 both", async () => {
    const userId = await createUser();
    await subscribe(userId);
    await insertCompletion({ userId, date: daysBack(3), hour: HOUR });
    await insertCompletion({ userId, date: daysBack(2), hour: HOUR });
    await insertCompletion({ userId, date: daysBack(1), hour: HOUR });

    const claimedAtSendTime: boolean[] = [];
    const calls: PushNudgePayload[] = [];
    const send: NudgeSend = async (_subscription, payload) => {
      claimedAtSendTime.push((await ledgerRows()).length === 1);
      calls.push(payload);
      return "sent";
    };

    const result = await runNotifyTick(ctx.db, {
      today: TODAY,
      hour: HOUR,
      sendPush: send,
      sendNative: {},
      sendEmail: noEmail,
    });
    expect(result).toEqual({
      push: { candidates: 1, claimed: 1, sent: 1, pruned: 0, failed: 0 },
      email: NO_EMAIL,
    });
    expect(claimedAtSendTime).toEqual([true]);
    expect(calls).toEqual([
      {
        title: "Miolos",
        body: "Sua sequência de 3 dias termina à meia-noite, no horário de Brasília. Jogue hoje para mantê-la.",
      },
    ]);

    await ctx.db.execute(sql`truncate table users cascade`);
    const single = await createUser();
    await subscribe(single);
    await insertCompletion({ userId: single, date: daysBack(1), hour: HOUR });
    const singular = fakeSend();
    await runNotifyTick(ctx.db, {
      today: TODAY,
      hour: HOUR,
      sendPush: singular.send,
      sendNative: {},
      sendEmail: noEmail,
    });
    expect(singular.calls.map((call) => call.payload.body)).toEqual([
      "Sua sequência de 1 dia termina à meia-noite, no horário de Brasília. Jogue hoje para mantê-la.",
    ]);
  });

  it("T-API-S145: two ticks with the same {today, hour} send exactly once — the ledger's write-once double-block", async () => {
    const userId = await createUser();
    await subscribe(userId);
    await insertCompletion({ userId, date: daysBack(1), hour: HOUR });

    const { send, calls } = fakeSend();
    const first = await runNotifyTick(ctx.db, {
      today: TODAY,
      hour: HOUR,
      sendPush: send,
      sendNative: {},
      sendEmail: noEmail,
    });
    const second = await runNotifyTick(ctx.db, {
      today: TODAY,
      hour: HOUR,
      sendPush: send,
      sendNative: {},
      sendEmail: noEmail,
    });

    expect(first.push.sent).toBe(1);

    expect(second).toEqual({
      push: { candidates: 0, claimed: 0, sent: 0, pruned: 0, failed: 0 },
      email: NO_EMAIL,
    });
    expect(calls).toHaveLength(1);
    expect(await ledgerRows()).toHaveLength(1);
  });

  it("T-API-S146: a counted today produces no candidate, no claim and no send", async () => {
    const userId = await createUser();
    await subscribe(userId);
    await insertCompletion({ userId, date: daysBack(1), hour: HOUR });
    await insertCompletion({ userId, date: TODAY, hour: 9 });

    const { send, calls } = fakeSend();
    const result = await runNotifyTick(ctx.db, {
      today: TODAY,
      hour: HOUR,
      sendPush: send,
      sendNative: {},
      sendEmail: noEmail,
    });
    expect(result).toEqual({
      push: { candidates: 0, claimed: 0, sent: 0, pruned: 0, failed: 0 },
      email: NO_EMAIL,
    });
    expect(calls).toHaveLength(0);
    expect(await ledgerRows()).toHaveLength(0);
  });

  it("T-API-S147: every `gone` endpoint is pruned, exactly that row — the sibling survives, is still sent to, and `pruned` counts them", async () => {
    const userId = await createUser();
    const dead = [await subscribe(userId), await subscribe(userId)];
    const alive = await subscribe(userId);
    await insertCompletion({ userId, date: daysBack(1), hour: HOUR });

    const { send, calls } = fakeSend((subscription) => {
      return subscription.endpoint === alive ? "sent" : "gone";
    });
    const result = await runNotifyTick(ctx.db, {
      today: TODAY,
      hour: HOUR,
      sendPush: send,
      sendNative: {},
      sendEmail: noEmail,
    });
    expect(result).toEqual({
      push: { candidates: 1, claimed: 1, sent: 1, pruned: 2, failed: 0 },
      email: NO_EMAIL,
    });

    expect(calls.map((call) => call.endpoint).sort()).toEqual(
      [...dead, alive].sort(),
    );

    const remaining = await ctx.db
      .select({ endpoint: pushSubscriptions.endpoint })
      .from(pushSubscriptions);
    expect(remaining).toEqual([{ endpoint: alive }]);
  });

  it("T-API-S148: a non-404/410 failure keeps the row, keeps the claim, counts `failed` — and the next tick does NOT retry (decision 7's priced residual as behavior)", async () => {
    const userId = await createUser();
    await subscribe(userId);
    await insertCompletion({ userId, date: daysBack(1), hour: HOUR });

    const { send, calls } = fakeSend(() => "failed");
    const result = await runNotifyTick(ctx.db, {
      today: TODAY,
      hour: HOUR,
      sendPush: send,
      sendNative: {},
      sendEmail: noEmail,
    });
    expect(result).toEqual({
      push: { candidates: 1, claimed: 1, sent: 0, pruned: 0, failed: 1 },
      email: NO_EMAIL,
    });

    expect(await ctx.db.select().from(pushSubscriptions)).toHaveLength(1);
    expect(await ledgerRows()).toHaveLength(1);

    const retry = await runNotifyTick(ctx.db, {
      today: TODAY,
      hour: HOUR,
      sendPush: send,
      sendNative: {},
      sendEmail: noEmail,
    });
    expect(retry).toEqual({
      push: { candidates: 0, claimed: 0, sent: 0, pruned: 0, failed: 0 },
      email: NO_EMAIL,
    });
    expect(calls).toHaveLength(1);
  });

  it("T-API-S150: a multi-subscription user takes ONE claim and one send per row, serially", async () => {
    const userId = await createUser();
    const first = await subscribe(userId);
    const second = await subscribe(userId);
    await insertCompletion({ userId, date: daysBack(1), hour: HOUR });

    let inFlight = 0;
    let overlapped = false;
    const calls: string[] = [];
    const send: NudgeSend = async (subscription) => {
      inFlight += 1;
      if (inFlight > 1) {
        overlapped = true;
      }
      await Promise.resolve();
      calls.push(subscription.endpoint);
      inFlight -= 1;
      return "sent";
    };

    const result = await runNotifyTick(ctx.db, {
      today: TODAY,
      hour: HOUR,
      sendPush: send,
      sendNative: {},
      sendEmail: noEmail,
    });
    expect(result).toEqual({
      push: { candidates: 1, claimed: 1, sent: 2, pruned: 0, failed: 0 },
      email: NO_EMAIL,
    });
    expect(overlapped).toBe(false);
    expect(calls.sort()).toEqual([first, second].sort());
    expect(await ledgerRows()).toHaveLength(1);
  });
});

describe("GET /cron/notify — the response contract (ADR-0068 decision 4)", () => {
  it("T-API-S149: the real route body strict-parses, its counters match the seeded scenario, and the per-line cron-notify log is emitted", async () => {
    const logSpy = vi.spyOn(console, "log").mockImplementation(() => {});
    const response = await GET(notifyRequest(`Bearer ${SECRET}`));
    expect(response.status).toBe(200);
    const body: unknown = await response.json();
    expect(cronNotifyResponseSchema.parse(body)).toEqual({
      push: { candidates: 0, claimed: 0, sent: 0, pruned: 0, failed: 0 },
      email: NO_EMAIL,
    });

    const lines = logSpy.mock.calls
      .map((call) => String(call[0]))
      .filter((line) => line.includes('"event":"cron-notify"'));
    expect(lines).toHaveLength(1);
    const parsed: unknown = JSON.parse(lines[0] ?? "{}");
    expect(parsed).toMatchObject({
      event: "cron-notify",
      push: { candidates: 0, sent: 0 },
      email: { candidates: 0, sent: 0 },
    });
  });
});

describe("GET /cron/notify — the native platforms (#480, ADR-0170)", () => {
  const RESEND = "https://api.resend.com/emails";
  const GOOGLE_TOKEN = "https://oauth2.googleapis.com/token";
  const FCM =
    "https://fcm.googleapis.com/v1/projects/miolos-test/messages:send";

  function network(googleStatus = 200) {
    const posted: string[] = [];
    vi.stubGlobal("fetch", (url: string) => {
      posted.push(url);
      return Promise.resolve(
        url === GOOGLE_TOKEN
          ? Response.json({ access_token: "ya29" }, { status: googleStatus })
          : Response.json({}),
      );
    });
    return posted;
  }

  function silenceLogs() {
    vi.spyOn(console, "error").mockImplementation(() => {});
    const log = vi.spyOn(console, "log").mockImplementation(() => {});
    return () => JSON.parse(String(log.mock.calls.at(-1)?.[0])) as unknown;
  }

  async function seedPhoneAndEmail(): Promise<void> {
    const userId = await createEmailCandidate("bia@example.org");
    await ctx.db
      .insert(nativePushTokens)
      .values({ token: "a:b", userId, platform: "android" });
    await createEmailCandidate();
  }

  it("T-API-S516: with no native key the tick answers 200 and emails as before; with the keys it reaches the phone too and logs the platforms that were on", async () => {
    const lastLog = silenceLogs();
    await seedPhoneAndEmail();
    const without = network();
    expect((await GET(notifyRequest(`Bearer ${SECRET}`))).status).toBe(200);
    expect(without).toEqual([RESEND, RESEND]);
    expect(lastLog()).toMatchObject({ event: "cron-notify", native: [] });

    await ctx.db.execute(sql`truncate table notification_sends`);
    stubNativeKeys();
    const posted = network();
    const response = await GET(notifyRequest(`Bearer ${SECRET}`));
    expect(response.status).toBe(200);
    expect(cronNotifyResponseSchema.parse(await response.json())).toEqual({
      push: { candidates: 1, claimed: 1, sent: 1, pruned: 0, failed: 0 },
      email: { candidates: 1, claimed: 1, sent: 1, failed: 0 },
    });
    expect(posted).toEqual([GOOGLE_TOKEN, FCM, RESEND]);
    expect(lastLog()).toMatchObject({ native: ["ios", "android"] });
  });

  it("T-API-S516: a key that is set and does not open answers 500, after the tick ran for email and the other platform", async () => {
    const lastLog = silenceLogs();
    await seedPhoneAndEmail();
    stubNativeKeys();
    vi.stubEnv("APNS_PRIVATE_KEY", "not a key");
    const phoneServed = network();
    expect((await GET(notifyRequest(`Bearer ${SECRET}`))).status).toBe(500);
    expect(phoneServed).toEqual([GOOGLE_TOKEN, FCM, RESEND]);
    expect(lastLog()).toMatchObject({ native: ["android"] });

    await ctx.db.execute(sql`truncate table notification_sends`);
    stubNativeKeys();
    const googleDown = network(503);
    const response = await GET(notifyRequest(`Bearer ${SECRET}`));
    expect(response.status).toBe(500);
    expect(
      cronNotifyResponseSchema.parse(await response.json()).email.sent,
    ).toBe(2);
    expect(googleDown).toEqual([GOOGLE_TOKEN, RESEND, RESEND]);
    expect(lastLog()).toMatchObject({ native: ["ios"] });
  });

  it("T-API-S516: VAPID and Resend are still required, native keys or not", async () => {
    stubNativeKeys();
    const posted = network();
    for (const missing of ["VAPID_PRIVATE_KEY", "RESEND_API_KEY"]) {
      vi.stubEnv(missing, undefined);
      const response = await GET(notifyRequest(`Bearer ${SECRET}`));
      expect(response.status, missing).toBe(503);
      vi.stubEnv(missing, "restored");
    }
    expect(posted).toEqual([]);
    expect(openNativeSenders).not.toHaveBeenCalled();
  });

  it("T-API-S519: the native senders are closed after the tick, and also when it throws", async () => {
    silenceLogs();
    const close = vi.fn();
    const opened = { sendNative: {}, broken: [], close };
    vi.mocked(openNativeSenders).mockResolvedValueOnce(opened);
    await GET(notifyRequest(`Bearer ${SECRET}`));
    expect(close).toHaveBeenCalledTimes(1);

    const sendNative = new Proxy(
      {},
      {
        get: () => {
          throw new Error("tick failed");
        },
      },
    );
    vi.mocked(openNativeSenders).mockResolvedValueOnce({
      ...opened,
      sendNative,
    });
    await expect(GET(notifyRequest(`Bearer ${SECRET}`))).rejects.toThrow(
      "tick failed",
    );
    expect(close).toHaveBeenCalledTimes(2);
  });
});
