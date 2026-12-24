import { inspect } from "node:util";

import {
  NATIVE_PUSH_PLATFORMS,
  type NativePushPlatform,
  type PushNudgePayload,
} from "@miolos/core";
import { pushSubscriptions, sql, users } from "@miolos/db";
import { nativePushTokens, notificationSends } from "@miolos/db/user";
import { createTestDb } from "@miolos/db/testing";
import {
  afterAll,
  beforeAll,
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from "vitest";

import { runNotifyTick } from "../src/notify/dispatcher";
import * as service from "../src/push/service";
import type { SendResult } from "../src/notify/transport";

let ctx: Awaited<ReturnType<typeof createTestDb>>;

beforeAll(async () => {
  ctx = await createTestDb();
}, 30_000);

beforeEach(async () => {
  await ctx.db.execute(sql`truncate table users cascade`);
});

afterAll(async () => {
  await ctx.close();
});

const TODAY = "2026-08-20";
const HOUR = 20;
const EMAIL = "ana@example.org";
const NOBODY = { candidates: 0, claimed: 0, sent: 0, failed: 0 };

type Endpoint = "web" | NativePushPlatform;

async function createPlayer(...endpoints: Endpoint[]): Promise<string> {
  const [user] = await ctx.db
    .insert(users)
    .values({
      email: EMAIL,
      emailVerifiedAt: new Date(0),
      reminderConsentAt: new Date(0),
    })
    .returning();
  if (!user) {
    throw new Error("users insert returned no row");
  }
  const userId = user.id;
  await ctx.db.execute(sql`
    insert into completions
      (user_id, game, date, completed_at, outcome, elapsed_ms, hints_used, guesses, on_time)
    values
      (${userId}::uuid, 'binairo', '2026-08-19',
       '2026-08-19 20:00:00-03', 'won', 1000, 0, null, true)
  `);
  for (const endpoint of endpoints) {
    await (endpoint === "web"
      ? ctx.db
          .insert(pushSubscriptions)
          .values({ endpoint, userId, p256dh: "p", auth: "a" })
      : ctx.db
          .insert(nativePushTokens)
          .values({ token: endpoint, userId, platform: endpoint }));
  }
  return userId;
}

function outbox(answers: Partial<Record<Endpoint, SendResult>> = {}) {
  const sent: { to: string; payload?: PushNudgePayload }[] = [];
  const push = (to: Endpoint, payload: PushNudgePayload) => {
    sent.push({ to, payload });
    return Promise.resolve(answers[to] ?? "sent");
  };
  return {
    sent,
    tick: (on: readonly NativePushPlatform[], hour = HOUR) =>
      runNotifyTick(ctx.db, {
        today: TODAY,
        hour,
        sendPush: ({ endpoint }, payload) =>
          push(endpoint as Endpoint, payload),
        sendNative: Object.fromEntries(
          on.map((platform) => [
            platform,
            (token: string, payload: PushNudgePayload) =>
              push(token as Endpoint, payload),
          ]),
        ),
        sendEmail: ({ to }) => {
          sent.push({ to });
          return Promise.resolve(true);
        },
      }),
  };
}

async function claims(): Promise<string[]> {
  const rows = await ctx.db.select().from(notificationSends);
  return rows.map((row) => row.channel).sort();
}

async function endpointsLeft(): Promise<string[]> {
  const web = await ctx.db.select().from(pushSubscriptions);
  const native = await ctx.db.select().from(nativePushTokens);
  return [
    ...web.map((row) => row.endpoint),
    ...native.map((row) => row.token).sort(),
  ];
}

describe("runNotifyTick across web, iOS and Android (#480, ADR-0170)", () => {
  it("T-API-S506: one claim covers every endpoint of the player with one payload, and later ticks send nothing", async () => {
    await createPlayer("web", "ios", "android");
    const { sent, tick } = outbox();

    expect(await tick(NATIVE_PUSH_PLATFORMS)).toEqual({
      push: { candidates: 1, claimed: 1, sent: 3, pruned: 0, failed: 0 },
      email: NOBODY,
    });
    expect(sent.map(({ to }) => to).sort()).toEqual(["android", "ios", "web"]);
    const payloads = new Set(
      sent.map(({ payload }) => JSON.stringify(payload)),
    );
    expect(payloads.size).toBe(1);
    expect(sent[0]?.payload?.body).toContain("1 dia");
    expect(await claims()).toEqual(["push"]);

    for (const hour of [HOUR, HOUR + 1]) {
      const later = await tick(NATIVE_PUSH_PLATFORMS, hour);
      expect(later.push.candidates).toBe(0);
      expect(later.email.candidates).toBe(0);
    }
    expect(sent).toHaveLength(3);
  });

  it.each<{
    answers: Record<Endpoint, SendResult>;
    left: Endpoint[];
    email: boolean;
  }>([
    {
      answers: { web: "gone", ios: "gone", android: "gone" },
      left: [],
      email: true,
    },
    {
      answers: { web: "sent", ios: "gone", android: "gone" },
      left: ["web"],
      email: false,
    },
    {
      answers: { web: "gone", ios: "sent", android: "gone" },
      left: ["ios"],
      email: false,
    },
    {
      answers: { web: "gone", ios: "gone", android: "failed" },
      left: ["android"],
      email: false,
    },
  ])(
    "T-API-S507: a dead endpoint is pruned from its own table, and email takes over in the same tick only when every one is dead — $answers",
    async ({ answers, left, email }) => {
      await createPlayer("web", "ios", "android");
      const { sent, tick } = outbox(answers);

      const result = await tick(NATIVE_PUSH_PLATFORMS);
      expect(result.push.pruned).toBe(3 - left.length);
      expect(await endpointsLeft()).toEqual(left);
      expect(result.email.sent).toBe(email ? 1 : 0);
      expect(sent.some(({ to }) => to === EMAIL)).toBe(email);
      expect(await claims()).toEqual(email ? ["email", "push"] : ["push"]);
    },
  );

  it("T-API-S507: a dead phone beside a browser that got the push brings no email, even when the player turns the browser off as the push goes out", async () => {
    const userId = await createPlayer("web", "ios");
    const emailed: string[] = [];
    const result = await runNotifyTick(ctx.db, {
      today: TODAY,
      hour: HOUR,
      sendPush: async () => {
        await ctx.db.execute(
          sql`delete from push_subscriptions where user_id = ${userId}::uuid`,
        );
        return "sent";
      },
      sendNative: { ios: () => Promise.resolve("gone") },
      sendEmail: ({ to }) => {
        emailed.push(to);
        return Promise.resolve(true);
      },
    });
    expect(result.push).toMatchObject({ sent: 1, pruned: 1 });
    expect(emailed).toEqual([]);
    expect(await endpointsLeft()).toEqual([]);
  });

  it("T-API-S508: a phone whose platform is off gets no send and no claim, does not hold back the email, and is caught up once when the platform comes back", async () => {
    const emailed = await createPlayer("ios");
    const { sent, tick } = outbox();
    expect((await tick(["android"])).push.candidates).toBe(0);
    expect(sent.map(({ to }) => to)).toEqual([EMAIL]);
    expect(await claims()).toEqual(["email"]);
    expect((await tick(NATIVE_PUSH_PLATFORMS, HOUR + 1)).push.sent).toBe(0);

    await ctx.db.execute(sql`delete from users where id = ${emailed}::uuid`);
    const waiting = await createPlayer("ios");
    await ctx.db.execute(
      sql`update users set reminder_consent_at = null where id = ${waiting}::uuid`,
    );
    sent.length = 0;
    await tick([]);
    expect(await claims()).toEqual([]);
    for (const hour of [HOUR + 1, HOUR + 2]) {
      await tick(["ios"], hour);
    }
    expect(sent.map(({ to }) => to)).toEqual(["ios"]);
    expect(await claims()).toEqual(["push"]);
    expect(await endpointsLeft()).toEqual(["ios"]);
  });

  it("T-API-S507a: a prune that fails logs no token and does not stop the player's other endpoints; the row it left still holds back the email", async () => {
    await createPlayer("ios", "android");
    const errors = vi.spyOn(console, "error").mockImplementation(() => {});
    const prune = vi
      .spyOn(service, "pruneNativeToken")
      .mockRejectedValue(new Error("Failed query: params: ios"));
    const { sent, tick } = outbox({ ios: "gone", android: "gone" });
    const result = await tick(NATIVE_PUSH_PLATFORMS);
    prune.mockRestore();

    expect(result.push).toMatchObject({ claimed: 1, pruned: 0, failed: 0 });
    expect(sent.map(({ to }) => to).sort()).toEqual(["android", "ios"]);
    expect(errors).toHaveBeenCalledTimes(2);
    expect(inspect(errors.mock.calls)).not.toContain("params");
    errors.mockRestore();
  });

  it("T-API-S506a: a merge can leave more endpoints than the ceiling, and a tick sends to the newest ten of each table, counting only platforms that are on", async () => {
    const userId = await createPlayer("web");
    for (const table of ["push_subscriptions", "native_push_tokens"]) {
      const web = table === "push_subscriptions";
      await ctx.db.execute(sql`
        insert into ${sql.raw(table)}
          (${sql.raw(web ? "endpoint, p256dh, auth" : "token, platform")}, user_id, created_at)
        select ${web ? "w" : "n"}::text || n, ${sql.raw(web ? "'p', 'a'" : "'ios'")},
               ${userId}::uuid, now() + n * interval '1 minute'
        from generate_series(1, 12) n
      `);
    }
    const { sent, tick } = outbox();
    expect((await tick(["ios"])).push.sent).toBe(20);
    const reached = sent.map(({ to }) => to);
    expect(reached).toContain("w12");
    expect(reached).toContain("n3");
    for (const old of ["web", "w2", "n2"]) {
      expect(reached).not.toContain(old);
    }

    await ctx.db.execute(sql`truncate table notification_sends`);
    await ctx.db.execute(sql`truncate table push_subscriptions`);
    await ctx.db.execute(
      sql`update native_push_tokens set platform = 'android' where token <> 'n1'`,
    );
    expect((await tick(["ios"])).push.sent).toBe(1);
    expect(sent.at(-1)?.to).toBe("n1");
  });

  it("T-API-S518: a dead browser hands the player to the email arm even when the account also has a phone whose platform is off", async () => {
    await createPlayer("web", "ios");
    const { sent, tick } = outbox({ web: "gone" });

    const result = await tick(["android"]);
    expect(result.push).toMatchObject({ claimed: 1, pruned: 1, failed: 0 });
    expect(sent.map(({ to }) => to)).toEqual(["web", EMAIL]);
    expect(await endpointsLeft()).toEqual(["ios"]);
  });
});
