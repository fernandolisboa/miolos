import { addDays, streakResponseSchema } from "@miolos/core";
import { pushSubscriptions, sessions, sql, users } from "@miolos/db";
import { todaySaoPaulo } from "@miolos/db/publishing";
import { createTestDb } from "@miolos/db/testing";
import { attachTokens, completions, nativePushTokens } from "@miolos/db/user";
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

import { POST as detachPost } from "../app/account/detach-email/route";
import { POST as reminderPost } from "../app/account/reminder-consent/route";
import { POST as confirmPost } from "../app/attach/confirm/route";
import { POST as dismissPost } from "../app/attach/dismiss/route";
import { POST as requestPost } from "../app/attach/request/route";
import { GET as streakGet } from "../app/streak/route";
import { attachEmailToUser } from "../src/attach/service";
import { SESSION_COOKIE_NAME } from "../src/session/cookie";
import { requireUserId } from "../src/session/service";
import { generateSessionToken, hashSessionToken } from "../src/session/token";

let ctx: Awaited<ReturnType<typeof createTestDb>>;

let dbOverride: Awaited<ReturnType<typeof createTestDb>>["db"] | undefined;

vi.mock("../src/db", () => ({
  getDb: () => dbOverride ?? ctx.db,
}));

const sendSpy = vi.hoisted(() =>
  vi.fn<(init: { to: string; url: string }) => Promise<void>>(() =>
    Promise.resolve(),
  ),
);
vi.mock("../src/email/transport", async (importOriginal) => {
  const actual =
    await importOriginal<typeof import("../src/email/transport")>();
  return { ...actual, sendMagicLinkEmail: sendSpy };
});

const mergeControl = vi.hoisted(() => ({
  failuresRemaining: 0,
  calls: 0,
  failWith: undefined as string | undefined,
  afterMerge: undefined as (() => Promise<void>) | undefined,
}));
vi.mock("@miolos/db/user", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@miolos/db/user")>();
  const mergeAccounts: typeof actual.mergeAccounts = async (
    db,
    a,
    b,
    dropDevicesOf,
  ) => {
    mergeControl.calls += 1;
    if (mergeControl.failuresRemaining > 0) {
      mergeControl.failuresRemaining -= 1;
      throw new Error(
        mergeControl.failWith ??
          "mergeAccounts: winner owns no session or identity handle (concurrent merge?)",
      );
    }
    const merged = await actual.mergeAccounts(db, a, b, dropDevicesOf);
    await mergeControl.afterMerge?.();
    return merged;
  };
  return { ...actual, mergeAccounts };
});

const attachControl = vi.hoisted(() => ({
  failUniqueOnce: false,
  before: undefined as (() => Promise<void>) | undefined,
}));
vi.mock("../src/attach/service", async (importOriginal) => {
  const actual = await importOriginal<typeof import("../src/attach/service")>();
  const attachEmailToUser: typeof actual.attachEmailToUser = async (
    db,
    init,
  ) => {
    if (attachControl.failUniqueOnce) {
      attachControl.failUniqueOnce = false;
      throw new Error(
        'duplicate key value violates unique constraint "users_verified_email_uq"',
      );
    }
    await attachControl.before?.();
    return actual.attachEmailToUser(db, init);
  };
  return { ...actual, attachEmailToUser };
});

beforeAll(async () => {
  ctx = await createTestDb();
}, 30_000);

beforeEach(async () => {
  await ctx.db.execute(sql`truncate table users, daily_puzzles cascade`);
  vi.stubEnv("WEB_ORIGIN", WEB);
  vi.stubEnv("RESEND_API_KEY", "re_test_key");
});

afterEach(() => {
  dbOverride = undefined;
  sendSpy.mockClear();
  sendSpy.mockImplementation(() => Promise.resolve());
  mergeControl.failuresRemaining = 0;
  mergeControl.calls = 0;
  mergeControl.failWith = undefined;
  mergeControl.afterMerge = undefined;
  attachControl.failUniqueOnce = false;
  attachControl.before = undefined;
  vi.unstubAllEnvs();
});

afterAll(async () => {
  await ctx.close();
});

const WEB = "https://miolos.app";
const EMAIL = "jogadora@example.com";
const VALID_BODY = {
  email: EMAIL,
  recoveryConsent: true,
  reminderConsent: false,
} as const;

const OLDER = new Date("2026-01-01T12:00:00.000Z");
const NEWER = new Date("2026-06-01T12:00:00.000Z");

async function createSession(
  createdAt?: Date,
): Promise<{ token: string; userId: string }> {
  const inserted = await ctx.db
    .insert(users)
    .values(createdAt ? { createdAt, updatedAt: createdAt } : {})
    .returning();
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

function jsonHeaders(sessionToken?: string): Headers {
  const headers = new Headers({ "content-type": "application/json" });
  if (sessionToken !== undefined) {
    headers.set("cookie", `${SESSION_COOKIE_NAME}=${sessionToken}`);
  }
  return headers;
}

async function postRequest(
  sessionToken: string | undefined,
  body: unknown,
  headers?: Headers,
): Promise<Response> {
  return requestPost(
    new NextRequest("http://localhost:3001/attach/request", {
      method: "POST",
      headers: headers ?? jsonHeaders(sessionToken),
      body: JSON.stringify(body),
    }),
  );
}

async function requestMagicLink(
  sessionToken: string,
  body: typeof VALID_BODY | { [key: string]: unknown } = VALID_BODY,
): Promise<string> {
  const response = await postRequest(sessionToken, body);
  expect(response.status).toBe(200);
  const call = sendSpy.mock.calls.at(-1)?.[0];
  if (!call) {
    throw new Error("transport was not called");
  }
  const raw = new URL(call.url).searchParams.get("token");
  if (!raw) {
    throw new Error("no token in the magic-link URL");
  }
  return raw;
}

async function postConfirm(
  rawToken: string,
  sessionToken?: string,
): Promise<Response> {
  return confirmPost(
    new NextRequest("http://localhost:3001/attach/confirm", {
      method: "POST",
      headers: jsonHeaders(sessionToken),
      body: JSON.stringify({ token: rawToken }),
    }),
  );
}

function cookieTokenOf(response: Response): string {
  const header = response.headers.get("set-cookie") ?? "";
  const match = /miolos_session=([^;]+)/.exec(header);
  const value = match?.[1];
  if (!value) {
    throw new Error("no session cookie on the response");
  }
  return value;
}

async function userRow(userId: string) {
  const rows = await ctx.db
    .select()
    .from(users)
    .where(sql`id = ${userId}`);
  const row = rows[0];
  if (!row) {
    throw new Error(`no users row for ${userId}`);
  }
  return row;
}

async function insertOnTimeWin(init: {
  userId: string;
  date: string;
}): Promise<void> {
  await ctx.db.insert(completions).values({
    userId: init.userId,
    game: "binairo",
    date: init.date,
    outcome: "won",
    completedAt: new Date(`${init.date}T15:00:00Z`),
    elapsedMs: 61_000,
    hintsUsed: 0,
    onTime: true,
  });
}

async function readStreak(sessionToken: string): Promise<number> {
  const response = await streakGet(
    new NextRequest("http://localhost:3001/streak", {
      method: "GET",
      headers: new Headers({
        cookie: `${SESSION_COOKIE_NAME}=${sessionToken}`,
      }),
    }),
  );
  expect(response.status).toBe(200);
  return streakResponseSchema.parse(await response.json()).streak;
}

describe("POST /attach/request — gates and fail-closed (plan 031 §7)", () => {
  it("T-API-S57: cross-site positive evidence is 403 before any DB touch", async () => {
    dbOverride = new Proxy({} as NonNullable<typeof dbOverride>, {
      get() {
        throw new Error("the guard must run before getDb()");
      },
    });
    const headers = jsonHeaders();
    headers.set("origin", "https://evil.example");
    headers.set("sec-fetch-site", "cross-site");

    const response = await postRequest(undefined, VALID_BODY, headers);
    expect(response.status).toBe(403);
    expect(await response.json()).toEqual({ error: "cross-site" });
  });

  it("T-API-S58: a non-JSON content type is 415, still before any DB touch", async () => {
    dbOverride = new Proxy({} as NonNullable<typeof dbOverride>, {
      get() {
        throw new Error("the JSON gate must run before getDb()");
      },
    });
    const response = await requestPost(
      new NextRequest("http://localhost:3001/attach/request", {
        method: "POST",
        headers: new Headers({ "content-type": "text/plain" }),
        body: JSON.stringify(VALID_BODY),
      }),
    );
    expect(response.status).toBe(415);
    expect(await response.json()).toEqual({ error: "unsupported-media-type" });
  });

  it("T-API-S59: no cookie and an unknown cookie are 401 no-session, and nothing is minted", async () => {
    const noCookie = await postRequest(undefined, VALID_BODY);
    expect(noCookie.status).toBe(401);

    const unknown = await postRequest(generateSessionToken(), VALID_BODY);
    expect(unknown.status).toBe(401);
    expect(await unknown.json()).toEqual({ error: "no-session" });

    expect(await ctx.db.select().from(users)).toHaveLength(0);
    expect(await ctx.db.select().from(attachTokens)).toHaveLength(0);
    expect(sendSpy).not.toHaveBeenCalled();
  });

  it("T-API-S60: a bad email, a false or absent recoveryConsent, and an absent reminderConsent are all 400", async () => {
    const { token } = await createSession();

    for (const body of [
      { ...VALID_BODY, email: "não-é-email" },
      { ...VALID_BODY, recoveryConsent: false },
      { email: EMAIL, reminderConsent: false },
      { email: EMAIL, recoveryConsent: true },
      { ...VALID_BODY, extra: 1 },
    ]) {
      const response = await postRequest(token, body);
      expect(response.status, JSON.stringify(body)).toBe(400);
      expect(await response.json()).toEqual({ error: "invalid-body" });
    }
    expect(await ctx.db.select().from(attachTokens)).toHaveLength(0);
    expect(sendSpy).not.toHaveBeenCalled();
  });

  it("T-API-S61: fail-closed — no RESEND_API_KEY (or no WEB_ORIGIN) is 503 with zero token rows and no transport call", async () => {
    const { token } = await createSession();

    vi.stubEnv("RESEND_API_KEY", undefined);
    const noKey = await postRequest(token, VALID_BODY);
    expect(noKey.status).toBe(503);
    expect(await noKey.json()).toEqual({ error: "email-unconfigured" });

    vi.stubEnv("RESEND_API_KEY", "re_test_key");
    vi.stubEnv("WEB_ORIGIN", undefined);
    const noOrigin = await postRequest(token, VALID_BODY);
    expect(noOrigin.status).toBe(503);
    expect(await noOrigin.json()).toEqual({ error: "email-unconfigured" });

    expect(await ctx.db.select().from(attachTokens)).toHaveLength(0);
    expect(sendSpy).not.toHaveBeenCalled();
  });

  it("T-API-S62: the happy path mints ONE hash-only row and sends the normalized address one /vincular URL with a 43-char token", async () => {
    const { token } = await createSession();

    const raw = await requestMagicLink(token, {
      email: "  Jogadora@Example.COM ",
      recoveryConsent: true,
      reminderConsent: false,
    });

    expect(sendSpy).toHaveBeenCalledTimes(1);
    const call = sendSpy.mock.calls[0]?.[0];
    expect(call?.to).toBe(EMAIL);
    expect(call?.url).toBe(`${WEB}/vincular?token=${raw}`);
    expect(raw).toMatch(/^[A-Za-z0-9_-]{43}$/);

    const rows = await ctx.db.select().from(attachTokens);
    expect(rows).toHaveLength(1);
    expect(rows[0]?.tokenHash).toBe(await hashSessionToken(raw));
    expect(rows[0]?.tokenHash).not.toBe(raw);
    expect(rows[0]?.email).toBe(EMAIL);
  });

  it("T-API-S63: the request writes NOTHING to users — consents ride the token row per the checkbox", async () => {
    const { token, userId } = await createSession(OLDER);

    await requestMagicLink(token, {
      email: EMAIL,
      recoveryConsent: true,
      reminderConsent: true,
    });

    const row = await userRow(userId);
    expect(row.email).toBeNull();
    expect(row.emailVerifiedAt).toBeNull();
    expect(row.recoveryConsentAt).toBeNull();
    expect(row.reminderConsentAt).toBeNull();
    expect(row.updatedAt.toISOString()).toBe(OLDER.toISOString());

    const tokens = await ctx.db.select().from(attachTokens);
    expect(tokens[0]?.reminderConsent).toBe(true);
  });

  it("T-API-S64: expired-but-recent rows still rate-limit (no cleanup-before-count loosening), and rows older than the hour ARE cleaned up", async () => {
    const { token, userId } = await createSession();

    for (let i = 0; i < 3; i += 1) {
      await requestMagicLink(token);
    }

    await ctx.db.execute(
      sql`update attach_tokens set created_at = now() - interval '31 minutes' where user_id = ${userId}`,
    );

    const fourth = await postRequest(token, VALID_BODY);
    expect(fourth.status).toBe(429);
    expect(await fourth.json()).toEqual({ error: "too-many-requests" });
    expect(sendSpy).toHaveBeenCalledTimes(3);

    await ctx.db.execute(
      sql`update attach_tokens set created_at = now() - interval '2 hours' where user_id = ${userId}`,
    );
    const fifth = await postRequest(token, VALID_BODY);
    expect(fifth.status).toBe(200);
    expect(await ctx.db.select().from(attachTokens)).toHaveLength(1);
  });

  it("T-API-S65: an attached account may resend its own address; a different address is 409 (D16)", async () => {
    const { token, userId } = await createSession();
    await ctx.db
      .update(users)
      .set({ email: EMAIL, emailVerifiedAt: sql`now()` })
      .where(sql`id = ${userId}`);

    const different = await postRequest(token, {
      ...VALID_BODY,
      email: "outra@example.com",
    });
    expect(different.status).toBe(409);
    expect(await different.json()).toEqual({ error: "email-already-attached" });
    expect(sendSpy).not.toHaveBeenCalled();

    const same = await postRequest(token, VALID_BODY);
    expect(same.status).toBe(200);
    expect(sendSpy).toHaveBeenCalledTimes(1);
  });

  it("T-API-S81: the per-email cap closes the mint-fresh-users mail-bombing shape for one inbox (D12)", async () => {
    for (let i = 0; i < 3; i += 1) {
      const { token } = await createSession();
      await requestMagicLink(token);
    }
    const fourth = await createSession();
    const response = await postRequest(fourth.token, VALID_BODY);
    expect(response.status).toBe(429);
    expect(await response.json()).toEqual({ error: "too-many-requests" });
    expect(sendSpy).toHaveBeenCalledTimes(3);
  });
});

describe("POST /attach/confirm — attach, single use, expiry (plan 031 §7)", () => {
  it("T-API-S66: the no-collision confirm attaches to the requester, stamps recovery only, touches no completions, and sets a cookie resolving to the winner", async () => {
    const { token, userId } = await createSession(OLDER);
    const today = await todaySaoPaulo(ctx.db);
    await insertOnTimeWin({ userId, date: today });
    const raw = await requestMagicLink(token);

    const response = await postConfirm(raw);
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ merged: false });

    expect(await ctx.db.select().from(attachTokens)).toHaveLength(0);
    const row = await userRow(userId);
    expect(row.email).toBe(EMAIL);
    expect(row.emailVerifiedAt).toBeInstanceOf(Date);
    expect(row.recoveryConsentAt).toBeInstanceOf(Date);
    expect(row.reminderConsentAt).toBeNull();
    expect(row.updatedAt.getTime()).toBeGreaterThan(OLDER.getTime());

    expect(await ctx.db.select().from(completions)).toHaveLength(1);

    const cookieToken = cookieTokenOf(response);
    expect(await requireUserId(ctx.db, cookieToken)).toBe(userId);
  });

  it("T-API-S67: reminder consent — a true token stamps it; a false token leaves a pre-existing stamp untouched (unchecked ≠ withdrawal)", async () => {
    const consented = await createSession();
    const rawTrue = await requestMagicLink(consented.token, {
      email: EMAIL,
      recoveryConsent: true,
      reminderConsent: true,
    });
    expect((await postConfirm(rawTrue)).status).toBe(200);
    expect((await userRow(consented.userId)).reminderConsentAt).toBeInstanceOf(
      Date,
    );

    const stamped = await createSession();
    const priorStamp = new Date("2026-07-01T12:00:00.000Z");
    await ctx.db
      .update(users)
      .set({ reminderConsentAt: priorStamp })
      .where(sql`id = ${stamped.userId}`);
    const rawFalse = await requestMagicLink(stamped.token, {
      email: "outra@example.com",
      recoveryConsent: true,
      reminderConsent: false,
    });
    expect((await postConfirm(rawFalse)).status).toBe(200);
    expect(
      (await userRow(stamped.userId)).reminderConsentAt?.toISOString(),
    ).toBe(priorStamp.toISOString());
  });

  it("T-API-S68: single use — a second confirm of the same token is 410 and changes nothing", async () => {
    const { token, userId } = await createSession();
    const raw = await requestMagicLink(token);
    expect((await postConfirm(raw)).status).toBe(200);
    const after = await userRow(userId);

    const replay = await postConfirm(raw);
    expect(replay.status).toBe(410);
    expect(await replay.json()).toEqual({ error: "invalid-or-expired" });
    expect(await userRow(userId)).toEqual(after);
    expect(replay.headers.get("set-cookie")).toBeNull();
  });

  it("T-API-S69: a token older than 30 minutes is 410 with the one generic error — no oracle distinguishes expired from unknown", async () => {
    const { token } = await createSession();
    const raw = await requestMagicLink(token);
    await ctx.db.execute(
      sql`update attach_tokens set created_at = now() - interval '31 minutes'`,
    );

    const expired = await postConfirm(raw);
    expect(expired.status).toBe(410);
    expect(await expired.json()).toEqual({ error: "invalid-or-expired" });

    const unknown = await postConfirm(generateSessionToken());
    expect(unknown.status).toBe(410);
    expect(await unknown.json()).toEqual({ error: "invalid-or-expired" });
  });

  it("T-API-S70: merge-on-collision — winner per created_at, loser tombstoned, the email on the winner, and the new cookie's GET /streak serves the MERGED streak", async () => {
    const today = await todaySaoPaulo(ctx.db);

    const x = await createSession(OLDER);
    await ctx.db
      .update(users)
      .set({ email: EMAIL, emailVerifiedAt: sql`now()` })
      .where(sql`id = ${x.userId}`);
    await insertOnTimeWin({ userId: x.userId, date: today });
    await insertOnTimeWin({ userId: x.userId, date: addDays(today, -2) });
    const b = await createSession(NEWER);
    await insertOnTimeWin({ userId: b.userId, date: addDays(today, -1) });
    await insertOnTimeWin({ userId: b.userId, date: addDays(today, -3) });

    const raw = await requestMagicLink(b.token);
    const response = await postConfirm(raw);
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ merged: true });

    const loser = await userRow(b.userId);
    expect(loser.email).toBeNull();
    expect(loser.emailVerifiedAt).toBeNull();
    expect(
      await ctx.db
        .select()
        .from(sessions)
        .where(sql`user_id = ${b.userId}`),
    ).toHaveLength(0);
    expect(
      await ctx.db
        .select()
        .from(completions)
        .where(sql`user_id = ${b.userId}`),
    ).toHaveLength(0);

    const winner = await userRow(x.userId);
    expect(winner.email).toBe(EMAIL);
    expect(winner.recoveryConsentAt).toBeInstanceOf(Date);

    const cookieToken = cookieTokenOf(response);
    expect(await requireUserId(ctx.db, cookieToken)).toBe(x.userId);
    expect(await readStreak(cookieToken)).toBe(4);

    expect(await requireUserId(ctx.db, b.token)).toBeUndefined();
    expect(await requireUserId(ctx.db, x.token)).toBe(x.userId);
    expect(await ctx.db.select().from(sessions)).toHaveLength(2);
  });

  it("T-API-S71: recovery and device move, by name — a fresh empty account requesting the attached email resolves the clicking browser to the old history, and the old device stays signed in", async () => {
    const today = await todaySaoPaulo(ctx.db);

    const old = await createSession(OLDER);
    await ctx.db
      .update(users)
      .set({ email: EMAIL, emailVerifiedAt: sql`now()` })
      .where(sql`id = ${old.userId}`);
    await insertOnTimeWin({ userId: old.userId, date: today });
    await insertOnTimeWin({ userId: old.userId, date: addDays(today, -1) });

    const fresh = await createSession(NEWER);
    const raw = await requestMagicLink(fresh.token);
    const response = await postConfirm(raw);
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ merged: true });

    const cookieToken = cookieTokenOf(response);
    expect(await requireUserId(ctx.db, cookieToken)).toBe(old.userId);
    expect(await readStreak(cookieToken)).toBe(2);

    expect(await ctx.db.select().from(sessions)).toHaveLength(2);
    expect(await requireUserId(ctx.db, old.token)).toBe(old.userId);
    expect(await requireUserId(ctx.db, fresh.token)).toBeUndefined();
  });

  it("T-API-S273: an OLDER anonymous requester confirming a newer holder's email loses to the holder, which keeps its email, its Google id and its consent (ADR-0089)", async () => {
    const today = await todaySaoPaulo(ctx.db);

    const requester = await createSession(OLDER);
    await insertOnTimeWin({ userId: requester.userId, date: today });

    const holder = await createSession(NEWER);
    const consentAt = new Date("2026-07-01T12:00:00.000Z");
    await ctx.db
      .update(users)
      .set({
        email: EMAIL,
        emailVerifiedAt: sql`now()`,
        recoveryConsentAt: consentAt,
        googleId: "google-sub-holder",
      })
      .where(sql`id = ${holder.userId}`);
    await insertOnTimeWin({ userId: holder.userId, date: addDays(today, -1) });

    const response = await postConfirm(await requestMagicLink(requester.token));
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ merged: true });

    const cookieToken = cookieTokenOf(response);
    expect(await requireUserId(ctx.db, cookieToken)).toBe(holder.userId);
    expect(await readStreak(cookieToken)).toBe(2);

    const winner = await userRow(holder.userId);
    expect(winner.email).toBe(EMAIL);
    expect(winner.googleId).toBe("google-sub-holder");
    expect(winner.recoveryConsentAt?.toISOString()).toBe(
      consentAt.toISOString(),
    );
    const tombstone = await userRow(requester.userId);
    expect(tombstone.email).toBeNull();
  });

  it.each([
    ["older", OLDER, NEWER],
    ["newer", NEWER, OLDER],
  ] as const)(
    "T-API-S274: a Google-linked requester (%s than the holder) confirming another account's email is refused, and its Google id never reaches that account (ADR-0089)",
    async (_age, requesterAt, holderAt) => {
      const today = await todaySaoPaulo(ctx.db);
      const requester = await createSession(requesterAt);
      await ctx.db
        .update(users)
        .set({ googleId: "google-sub-requester" })
        .where(sql`id = ${requester.userId}`);
      const holder = await createSession(holderAt);
      await ctx.db
        .update(users)
        .set({ email: EMAIL, emailVerifiedAt: sql`now()` })
        .where(sql`id = ${holder.userId}`);
      await insertOnTimeWin({ userId: holder.userId, date: today });

      const response = await postConfirm(
        await requestMagicLink(requester.token),
      );
      expect(response.status).toBe(409);
      expect(await response.json()).toEqual({ error: "sign-in-attached" });
      expect(response.headers.get("set-cookie")).toBeNull();

      const holderRow = await userRow(holder.userId);
      expect(holderRow.email).toBe(EMAIL);
      expect(holderRow.googleId).toBeNull();
      const requesterRow = await userRow(requester.userId);
      expect(requesterRow.email).toBeNull();
      expect(requesterRow.googleId).toBe("google-sub-requester");
      expect(await requireUserId(ctx.db, holder.token)).toBe(holder.userId);
      expect(await readStreak(holder.token)).toBe(1);
    },
  );

  it("T-API-S72: a requester tombstoned between request and confirm gets 410 and no write anywhere", async () => {
    const { token, userId } = await createSession(OLDER);
    const raw = await requestMagicLink(token);

    await ctx.db.delete(sessions).where(sql`user_id = ${userId}`);

    const response = await postConfirm(raw);
    expect(response.status).toBe(410);
    expect(await response.json()).toEqual({ error: "invalid-or-expired" });

    const row = await userRow(userId);
    expect(row.email).toBeNull();
    expect(row.recoveryConsentAt).toBeNull();
    expect(row.updatedAt.toISOString()).toBe(OLDER.toISOString());
  });

  it("T-API-S73: a winner-liveness throw is retried once with a re-derived pair; a persistent failure is 409 with the token spent", async () => {
    const today = await todaySaoPaulo(ctx.db);
    const x = await createSession(OLDER);
    await ctx.db
      .update(users)
      .set({ email: EMAIL, emailVerifiedAt: sql`now()` })
      .where(sql`id = ${x.userId}`);
    await insertOnTimeWin({ userId: x.userId, date: today });
    const b = await createSession(NEWER);

    mergeControl.failuresRemaining = 1;
    const raw = await requestMagicLink(b.token);
    const retried = await postConfirm(raw);
    expect(retried.status).toBe(200);
    expect(await retried.json()).toEqual({ merged: true });
    expect(mergeControl.calls).toBe(2);

    await ctx.db.execute(sql`truncate table users cascade`);
    const x2 = await createSession(OLDER);
    await ctx.db
      .update(users)
      .set({ email: EMAIL, emailVerifiedAt: sql`now()` })
      .where(sql`id = ${x2.userId}`);
    const b2 = await createSession(NEWER);
    const raw2 = await requestMagicLink(b2.token);
    mergeControl.failuresRemaining = 2;
    const conflicted = await postConfirm(raw2);
    expect(conflicted.status).toBe(409);
    expect(await conflicted.json()).toEqual({ error: "confirm-conflict" });
    const replay = await postConfirm(raw2);
    expect(replay.status).toBe(410);
  });

  it("T-API-S82: an attacker-requested token confirmed by the victim leaves the attacker's original cookie resolving to NOTHING, while the victim's other device stays signed in", async () => {
    const today = await todaySaoPaulo(ctx.db);

    const victim = await createSession(OLDER);
    await ctx.db
      .update(users)
      .set({ email: EMAIL, emailVerifiedAt: sql`now()` })
      .where(sql`id = ${victim.userId}`);
    await insertOnTimeWin({ userId: victim.userId, date: today });

    const attacker = await createSession(NEWER);
    const raw = await requestMagicLink(attacker.token);

    const response = await postConfirm(raw);
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ merged: true });

    expect(await requireUserId(ctx.db, attacker.token)).toBeUndefined();
    expect(await requireUserId(ctx.db, victim.token)).toBe(victim.userId);

    const cookieToken = cookieTokenOf(response);
    expect(await requireUserId(ctx.db, cookieToken)).toBe(victim.userId);

    expect(await ctx.db.select().from(sessions)).toHaveLength(2);
    expect(await readStreak(cookieToken)).toBe(1);
    expect(await ctx.db.select().from(completions)).toHaveLength(1);
  });

  it("T-API-S870: a stranger's browser and phone registered before a merging confirm never reach the player's account; the player's own stay", async () => {
    const victim = await createSession(OLDER);
    await ctx.db
      .update(users)
      .set({ email: EMAIL, emailVerifiedAt: sql`now()` })
      .where(sql`id = ${victim.userId}`);
    const stranger = await createSession(NEWER);
    const keys = { p256dh: "p256dh-key", auth: "auth-key" };
    await ctx.db.insert(pushSubscriptions).values([
      { endpoint: "https://push.example.org/own", ...victim, ...keys },
      { endpoint: "https://push.example.org/stranger", ...stranger, ...keys },
    ]);
    await ctx.db.insert(nativePushTokens).values([
      { token: "0a", platform: "ios", userId: victim.userId },
      { token: "0b", platform: "ios", userId: stranger.userId },
      { token: "s:1", platform: "android", userId: stranger.userId },
    ]);

    const response = await postConfirm(await requestMagicLink(stranger.token));
    expect(await response.json()).toEqual({ merged: true });

    expect(
      await ctx.db
        .select({
          endpoint: pushSubscriptions.endpoint,
          userId: pushSubscriptions.userId,
        })
        .from(pushSubscriptions),
    ).toEqual([
      { endpoint: "https://push.example.org/own", userId: victim.userId },
    ]);
    expect(
      await ctx.db
        .select({
          token: nativePushTokens.token,
          userId: nativePushTokens.userId,
        })
        .from(nativePushTokens),
    ).toEqual([{ token: "0a", userId: victim.userId }]);
  });

  it.each([
    ["the first merge", 0],
    ["the liveness retry", 1],
  ])(
    "T-API-S322: a merging confirm deletes the requester's sessions inside %s — its old cookie never resolves to the holder, and the holder's own sessions stay",
    async (_label, failures) => {
      const holder = await createSession(OLDER);
      await ctx.db
        .update(users)
        .set({ email: EMAIL, emailVerifiedAt: sql`now()` })
        .where(sql`id = ${holder.userId}`);
      const requester = await createSession(NEWER);
      const raw = await requestMagicLink(requester.token);
      mergeControl.failuresRemaining = failures;

      const resolvedRightAfterMerge: (string | undefined)[] = [];
      mergeControl.afterMerge = async () => {
        resolvedRightAfterMerge.push(
          await requireUserId(ctx.db, requester.token),
        );
      };

      const response = await postConfirm(raw);
      expect(response.status).toBe(200);
      expect(await response.json()).toEqual({ merged: true });

      expect(mergeControl.calls).toBe(failures + 1);
      expect(resolvedRightAfterMerge).toEqual([undefined]);
      expect(await requireUserId(ctx.db, requester.token)).toBeUndefined();
      expect(await requireUserId(ctx.db, holder.token)).toBe(holder.userId);
      expect(await requireUserId(ctx.db, cookieTokenOf(response))).toBe(
        holder.userId,
      );
    },
  );

  it("T-API-S79a: the stale-intent guard runs BEFORE any merge — a live E2 token whose email has a verified holder is 409 with ZERO merge, holder untouched, no tombstone", async () => {
    const today = await todaySaoPaulo(ctx.db);
    const E2 = "segunda@example.com";

    const holder = await createSession(OLDER);
    await ctx.db
      .update(users)
      .set({ email: E2, emailVerifiedAt: sql`now()` })
      .where(sql`id = ${holder.userId}`);
    await insertOnTimeWin({ userId: holder.userId, date: today });

    const requester = await createSession(NEWER);
    const rawE2 = await requestMagicLink(requester.token, {
      email: E2,
      recoveryConsent: true,
      reminderConsent: false,
    });
    await ctx.db
      .update(users)
      .set({ email: EMAIL, emailVerifiedAt: sql`now()` })
      .where(sql`id = ${requester.userId}`);

    const response = await postConfirm(rawE2);
    expect(response.status).toBe(409);
    expect(await response.json()).toEqual({ error: "email-already-attached" });

    expect(mergeControl.calls).toBe(0);

    const holderRow = await userRow(holder.userId);
    expect(holderRow.email).toBe(E2);
    expect(holderRow.emailVerifiedAt).toBeInstanceOf(Date);
    expect(await requireUserId(ctx.db, holder.token)).toBe(holder.userId);
    expect(
      await ctx.db
        .select()
        .from(completions)
        .where(sql`user_id = ${holder.userId}`),
    ).toHaveLength(1);

    expect((await userRow(requester.userId)).email).toBe(EMAIL);
    expect((await postConfirm(rawE2)).status).toBe(410);
  });

  it("T-API-S83: a NON-guard mergeAccounts failure is never swallowed into 410/409 — it rethrows (the deployed 500, the completions route's own deliberate-500 idiom) with the error logged", async () => {
    const x = await createSession(OLDER);
    await ctx.db
      .update(users)
      .set({ email: EMAIL, emailVerifiedAt: sql`now()` })
      .where(sql`id = ${x.userId}`);
    const b = await createSession(NEWER);
    const raw = await requestMagicLink(b.token);

    const errorSpy = vi
      .spyOn(console, "error")
      .mockImplementation(() => undefined);
    try {
      mergeControl.failuresRemaining = 1;
      mergeControl.failWith = "connection reset mid-merge";

      await expect(postConfirm(raw)).rejects.toThrow(
        "connection reset mid-merge",
      );

      expect(mergeControl.calls).toBe(1);
      expect(errorSpy).toHaveBeenCalledWith(
        "attach confirm: mergeAccounts failed mid-operation",
        expect.any(Error),
      );
    } finally {
      errorSpy.mockRestore();
    }

    expect((await userRow(x.userId)).email).toBe(EMAIL);
  });

  it("T-API-S79: the pending-token side door is closed — a live token for E2 confirmed after E1 attached is 409, token spent, email unchanged", async () => {
    const { token, userId } = await createSession();
    const rawE2 = await requestMagicLink(token, {
      email: "segunda@example.com",
      recoveryConsent: true,
      reminderConsent: false,
    });

    await ctx.db
      .update(users)
      .set({ email: EMAIL, emailVerifiedAt: sql`now()` })
      .where(sql`id = ${userId}`);

    const response = await postConfirm(rawE2);
    expect(response.status).toBe(409);
    expect(await response.json()).toEqual({ error: "email-already-attached" });

    expect((await userRow(userId)).email).toBe(EMAIL);

    const replay = await postConfirm(rawE2);
    expect(replay.status).toBe(410);
  });

  it("T-API-S80: a users_verified_email_uq violation on the attach UPDATE maps to the same 409, token spent (the concurrent-confirm window)", async () => {
    const { token } = await createSession();
    const raw = await requestMagicLink(token);
    attachControl.failUniqueOnce = true;

    const response = await postConfirm(raw);
    expect(response.status).toBe(409);
    expect(await response.json()).toEqual({ error: "confirm-conflict" });

    const replay = await postConfirm(raw);
    expect(replay.status).toBe(410);
  });
});

describe("an account's first email leaves only the confirming browser on it (ADR-0183)", () => {
  async function addSession(userId: string): Promise<string> {
    const token = generateSessionToken();
    await ctx.db
      .insert(sessions)
      .values({ tokenHash: await hashSessionToken(token), userId });
    return token;
  }

  async function registerDevices(userId: string, name: string): Promise<void> {
    await ctx.db.insert(pushSubscriptions).values({
      endpoint: `https://push.example.org/${name}`,
      userId,
      p256dh: "p256dh-key",
      auth: "auth-key",
    });
    await ctx.db
      .insert(nativePushTokens)
      .values({ token: name, platform: "ios", userId });
  }

  async function deviceOwners(): Promise<string[]> {
    const rows = [
      ...(await ctx.db
        .select({ userId: pushSubscriptions.userId })
        .from(pushSubscriptions)),
      ...(await ctx.db
        .select({ userId: nativePushTokens.userId })
        .from(nativePushTokens)),
    ];
    return rows.map((row) => row.userId);
  }

  it.each([
    ["another browser", false],
    ["the browser that asked", true],
  ])(
    "T-API-S890: confirmed from %s, the account's earlier sessions and reminder devices go and the fresh session stays; no other account is touched",
    async (_label, sameBrowser) => {
      const requester = await createSession();
      const second = await addSession(requester.userId);
      const bystander = await createSession();
      await registerDevices(requester.userId, "0a");
      await registerDevices(bystander.userId, "0b");

      const response = await postConfirm(
        await requestMagicLink(requester.token),
        sameBrowser ? requester.token : undefined,
      );
      expect(response.status).toBe(200);
      expect(await response.json()).toEqual({ merged: false });

      expect(await requireUserId(ctx.db, requester.token)).toBeUndefined();
      expect(await requireUserId(ctx.db, second)).toBeUndefined();
      expect(await requireUserId(ctx.db, cookieTokenOf(response))).toBe(
        requester.userId,
      );
      expect(await requireUserId(ctx.db, bystander.token)).toBe(
        bystander.userId,
      );
      expect(await deviceOwners()).toEqual([
        bystander.userId,
        bystander.userId,
      ]);
    },
  );

  it("T-API-S891: an attach the database refuses drops nothing, so the account keeps its way in", async () => {
    const holder = await createSession(OLDER);
    await ctx.db
      .update(users)
      .set({ email: EMAIL, emailVerifiedAt: sql`now()` })
      .where(sql`id = ${holder.userId}`);
    const requester = await createSession(NEWER);
    await registerDevices(requester.userId, "0a");

    await expect(
      attachEmailToUser(ctx.db, {
        userId: requester.userId,
        email: EMAIL,
        reminderConsent: false,
        tokenCreatedAt: new Date(),
      }),
    ).rejects.toThrow();

    expect(await requireUserId(ctx.db, requester.token)).toBe(requester.userId);
    expect(await deviceOwners()).toEqual([requester.userId, requester.userId]);
  });

  it("T-API-S892: confirming the email an account already has signs nothing out", async () => {
    const holder = await createSession();
    await ctx.db
      .update(users)
      .set({ email: EMAIL, emailVerifiedAt: sql`now()` })
      .where(sql`id = ${holder.userId}`);
    await registerDevices(holder.userId, "0a");

    const response = await postConfirm(await requestMagicLink(holder.token));
    expect(response.status).toBe(200);
    expect(await requireUserId(ctx.db, holder.token)).toBe(holder.userId);
    expect(await deviceOwners()).toEqual([holder.userId, holder.userId]);
  });

  it("T-API-S893: an account that signs in with Google takes its first email only from a browser signed in to it", async () => {
    const requester = await createSession();
    const second = await addSession(requester.userId);
    const bystander = await createSession();
    await ctx.db
      .update(users)
      .set({ googleId: "sub-1" })
      .where(sql`id = ${requester.userId}`);
    const before = await userRow(requester.userId);

    for (const elsewhere of [
      undefined,
      bystander.token,
      generateSessionToken(),
    ]) {
      const refused = await postConfirm(
        await requestMagicLink(requester.token),
        elsewhere,
      );
      expect(refused.status).toBe(409);
      expect(await refused.json()).toEqual({ error: "other-browser" });
      expect(refused.headers.get("set-cookie")).toBeNull();
    }
    expect(await userRow(requester.userId)).toEqual(before);
    expect(await requireUserId(ctx.db, second)).toBe(requester.userId);

    const response = await postConfirm(
      await requestMagicLink(requester.token),
      requester.token,
    );
    expect(response.status).toBe(200);
    expect(await userRow(requester.userId)).toMatchObject({
      email: EMAIL,
      googleId: "sub-1",
    });
    expect(await requireUserId(ctx.db, second)).toBeUndefined();
    expect(await requireUserId(ctx.db, cookieTokenOf(response))).toBe(
      requester.userId,
    );
  });
});

describe("the account a write lands on is settled as it is written (ADR-0183)", () => {
  function openRequest(path: string, sessionToken: string) {
    const body = new TransformStream<Uint8Array, Uint8Array>();
    const init = {
      method: "POST",
      headers: jsonHeaders(sessionToken),
      body: body.readable,
      duplex: "half" as const,
    };
    return {
      request: new NextRequest(`http://localhost:3001${path}`, init),
      finish: async (payload: unknown) => {
        const writer = body.writable.getWriter();
        await writer.write(new TextEncoder().encode(JSON.stringify(payload)));
        await writer.close();
      },
    };
  }

  it("T-API-S895: a request whose session ends before its body is in answers 401 and writes nothing", async () => {
    const { token, userId } = await createSession();
    const raw = await requestMagicLink(token);
    const open = openRequest("/account/detach-email", token);
    const answer = detachPost(open.request);
    await new Promise((resolve) => setTimeout(resolve, 50));

    const confirmed = await postConfirm(raw);
    expect(confirmed.status).toBe(200);
    await open.finish({ confirm: true });

    expect((await answer).status).toBe(401);
    expect((await userRow(userId)).email).toBe(EMAIL);
    expect(await requireUserId(ctx.db, cookieTokenOf(confirmed))).toBe(userId);
  });

  it("T-API-S896: a confirm that finds another email already on the account writes nothing, opens no session and answers 409", async () => {
    const { token, userId } = await createSession();
    const raw = await requestMagicLink(token);
    attachControl.before = async () => {
      await ctx.db
        .update(users)
        .set({ email: "outra@example.com", emailVerifiedAt: sql`now()` })
        .where(sql`id = ${userId}`);
    };

    const response = await postConfirm(raw);
    expect(response.status).toBe(409);
    expect(await response.json()).toEqual({ error: "email-already-attached" });
    expect(response.headers.get("set-cookie")).toBeNull();
    expect((await userRow(userId)).email).toBe("outra@example.com");
    expect(await ctx.db.select().from(sessions)).toHaveLength(1);
  });
});

describe("POST /attach/dismiss — the permanent, idempotent decline (D9)", () => {
  it("T-API-S76: stamps dismissed_at with explicit updated_at, re-posts touch zero rows, the guards hold, and a non-empty body is 400", async () => {
    const { token, userId } = await createSession(OLDER);

    const response = await dismissPost(
      new NextRequest("http://localhost:3001/attach/dismiss", {
        method: "POST",
        headers: jsonHeaders(token),
        body: JSON.stringify({}),
      }),
    );
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ dismissed: true });

    const stamped = await userRow(userId);
    expect(stamped.attachPromptDismissedAt).toBeInstanceOf(Date);

    expect(stamped.updatedAt.toISOString()).toBe(
      stamped.attachPromptDismissedAt?.toISOString(),
    );

    const replay = await dismissPost(
      new NextRequest("http://localhost:3001/attach/dismiss", {
        method: "POST",
        headers: jsonHeaders(token),
        body: JSON.stringify({}),
      }),
    );
    expect(replay.status).toBe(200);
    expect(await userRow(userId)).toEqual(stamped);

    const noSession = await dismissPost(
      new NextRequest("http://localhost:3001/attach/dismiss", {
        method: "POST",
        headers: jsonHeaders(),
        body: JSON.stringify({}),
      }),
    );
    expect(noSession.status).toBe(401);

    const crossHeaders = jsonHeaders(token);
    crossHeaders.set("sec-fetch-site", "cross-site");
    const crossSite = await dismissPost(
      new NextRequest("http://localhost:3001/attach/dismiss", {
        method: "POST",
        headers: crossHeaders,
        body: JSON.stringify({}),
      }),
    );
    expect(crossSite.status).toBe(403);

    const smuggled = await dismissPost(
      new NextRequest("http://localhost:3001/attach/dismiss", {
        method: "POST",
        headers: jsonHeaders(token),
        body: JSON.stringify({ anything: true }),
      }),
    );
    expect(smuggled.status).toBe(400);
    expect(await smuggled.json()).toEqual({ error: "invalid-body" });
  });
});

async function postDetach(sessionToken: string): Promise<Response> {
  return detachPost(
    new NextRequest("http://localhost:3001/account/detach-email", {
      method: "POST",
      headers: jsonHeaders(sessionToken),
      body: JSON.stringify({ confirm: true }),
    }),
  );
}

describe("removing the email resets no attach limit and revives no link (#36, ADR-0082)", () => {
  it("T-API-S212: two links to a victim, attach and detach your own address, and the victim's hourly cap still stands", async () => {
    const attacker = await createSession();
    const victim = { ...VALID_BODY, email: "victim@example.com" };
    for (let i = 0; i < 2; i += 1) {
      expect((await postRequest(attacker.token, victim)).status).toBe(200);
    }
    const own = await requestMagicLink(attacker.token, {
      ...VALID_BODY,
      email: "own@example.com",
    });
    const confirmed = await postConfirm(own);
    expect(confirmed.status).toBe(200);
    const session = cookieTokenOf(confirmed);
    expect((await postDetach(session)).status).toBe(200);

    const statuses: number[] = [];
    for (let i = 0; i < 3; i += 1) {
      statuses.push((await postRequest(session, victim)).status);
    }
    expect(statuses[2]).toBe(429);
    expect(
      sendSpy.mock.calls.filter(([call]) => call.to === "victim@example.com"),
    ).toHaveLength(3);
  });

  it("T-API-S213: a link minted before a detach is refused after it, with the one generic 410", async () => {
    const { token, userId } = await createSession();
    const first = await requestMagicLink(token);
    const confirmed = await postConfirm(first);
    const session = cookieTokenOf(confirmed);
    const minted = await requestMagicLink(session);
    expect((await postDetach(session)).status).toBe(200);

    const late = await postConfirm(minted);
    expect(late.status).toBe(410);
    expect(await late.json()).toEqual({ error: "invalid-or-expired" });
    expect((await userRow(userId)).email).toBeNull();
  });
});

describe("withdrawal marks outlive a re-attach (#36, ADR-0082)", () => {
  it("T-API-S215: a link minted before a detach stays refused after the player attaches again", async () => {
    const { token } = await createSession();
    const session = cookieTokenOf(
      await postConfirm(await requestMagicLink(token)),
    );
    const stale = await requestMagicLink(session);
    expect((await postDetach(session)).status).toBe(200);
    const reattached = await postConfirm(await requestMagicLink(session));
    expect(reattached.status).toBe(200);

    const late = await postConfirm(stale);
    expect(late.status).toBe(410);
    expect(await late.json()).toEqual({ error: "invalid-or-expired" });
  });

  it("T-API-S216: a ticked link minted before the reminder was unticked in Ajustes grants no reminder when confirmed later", async () => {
    const { token, userId } = await createSession();
    const ticked = { ...VALID_BODY, reminderConsent: true };
    const first = await requestMagicLink(token, ticked);
    const second = await requestMagicLink(token, ticked);
    const session = cookieTokenOf(await postConfirm(first));
    expect((await userRow(userId)).reminderConsentAt).toBeInstanceOf(Date);

    const untick = await reminderPost(
      new NextRequest("http://localhost:3001/account/reminder-consent", {
        method: "POST",
        headers: jsonHeaders(session),
        body: JSON.stringify({ granted: false }),
      }),
    );
    expect(untick.status).toBe(200);

    expect((await postConfirm(second)).status).toBe(200);
    expect((await userRow(userId)).reminderConsentAt).toBeNull();
    const grants = await ctx.db.execute(
      sql`select count(*)::int as n from consent_events
           where user_id = ${userId} and consent = 'reminder' and action = 'granted'`,
    );
    expect(grants.rows[0]?.["n"]).toBe(1);
  });
});
