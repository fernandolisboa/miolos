import { sql } from "drizzle-orm";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";

import {
  claimNudgeSend,
  listEmailNudgeCandidates,
  listPushNudgeCandidates,
  readTickInstant,
} from "../src/notify";
import { notificationSends, pushSubscriptions, users } from "../src/schema";
import { createTestDb } from "../src/testing";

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

async function createUser(): Promise<string> {
  const inserted = await ctx.db.insert(users).values({}).returning();
  const user = inserted[0];
  if (!user) {
    throw new Error("users insert returned no row");
  }
  return user.id;
}

let endpointCounter = 0;

async function subscribe(userId: string): Promise<void> {
  endpointCounter += 1;
  await ctx.db.insert(pushSubscriptions).values({
    endpoint: `https://push.example/${endpointCounter}`,
    userId,
    p256dh: "p",
    auth: "a",
  });
}

async function insertCompletion(init: {
  userId: string;
  date: string;
  hour: number;
  minute?: number;
  outcome?: "won" | "lost";
  onTime?: boolean;
}): Promise<void> {
  const hh = String(init.hour).padStart(2, "0");
  const mm = String(init.minute ?? 0).padStart(2, "0");
  const instant = `${init.date} ${hh}:${mm}:00-03`;
  await ctx.db.execute(sql`
    insert into completions
      (user_id, game, date, completed_at, outcome, elapsed_ms, hints_used, guesses, on_time)
    values
      (${init.userId}::uuid, 'binairo', ${init.date}::date,
       ${instant}::timestamptz, ${init.outcome ?? "won"}::text,
       1000, 0, null, ${init.onTime ?? true}::boolean)
  `);
}

const TODAY = "2026-08-20";
const YESTERDAY = "2026-08-19";

describe("notification_sends schema (#146, ADR-0064 d7)", () => {
  it("T-DB-S77: the column set, composite PK, channel CHECK and FK cascade reached the database", async () => {
    const columns = await ctx.db.execute(
      sql`select column_name from information_schema.columns
           where table_schema = 'public' and table_name = 'notification_sends'
           order by column_name`,
    );
    expect(columns.rows.map((row) => row["column_name"])).toEqual([
      "channel",
      "date",
      "sent_at",
      "user_id",
    ]);

    const userId = await createUser();

    let thrown: unknown;
    try {
      await ctx.db.execute(sql`
        insert into notification_sends (user_id, date, channel)
        values (${userId}::uuid, ${TODAY}::date, 'sms')
      `);
    } catch (error) {
      thrown = error;
    }
    let messages = "";
    let current: unknown = thrown;
    while (current instanceof Error) {
      messages += current.message;
      current = current.cause;
    }
    expect(messages).toContain("notification_sends_channel_check");

    await claimNudgeSend(ctx.db, { userId, date: TODAY, channel: "push" });
    let duplicate: unknown;
    try {
      await ctx.db.execute(sql`
        insert into notification_sends (user_id, date, channel)
        values (${userId}::uuid, ${TODAY}::date, 'push')
      `);
    } catch (error) {
      duplicate = error;
    }
    expect(duplicate).toBeInstanceOf(Error);

    await ctx.db.execute(sql`delete from users where id = ${userId}::uuid`);
    expect(await ctx.db.select().from(notificationSends)).toHaveLength(0);
  });
});

describe("claimNudgeSend (#146, ADR-0064 d7 — claim-first)", () => {
  it("T-DB-S78: the first claim owns the send, a replay owns nothing, channels claim independently", async () => {
    const userId = await createUser();

    expect(
      await claimNudgeSend(ctx.db, { userId, date: TODAY, channel: "push" }),
    ).toBe(true);

    expect(
      await claimNudgeSend(ctx.db, { userId, date: TODAY, channel: "push" }),
    ).toBe(false);
    expect(await ctx.db.select().from(notificationSends)).toHaveLength(1);

    expect(
      await claimNudgeSend(ctx.db, { userId, date: TODAY, channel: "email" }),
    ).toBe(true);

    expect(
      await claimNudgeSend(ctx.db, {
        userId,
        date: YESTERDAY,
        channel: "push",
      }),
    ).toBe(true);
    expect(await ctx.db.select().from(notificationSends)).toHaveLength(3);
  });
});

describe("listPushNudgeCandidates — the at-risk conjunction (#146, ADR-0064 d6)", () => {
  it("T-DB-S79: yesterday won∧on-time + today empty ⇒ candidate; a counted today, a lost or late-only yesterday, no subscription, or a ledger row on either channel each exclude", async () => {
    const candidate = await createUser();
    await subscribe(candidate);
    await insertCompletion({ userId: candidate, date: YESTERDAY, hour: 20 });

    const doneToday = await createUser();
    await subscribe(doneToday);
    await insertCompletion({ userId: doneToday, date: YESTERDAY, hour: 20 });
    await insertCompletion({ userId: doneToday, date: TODAY, hour: 9 });

    const lostYesterday = await createUser();
    await subscribe(lostYesterday);
    await insertCompletion({
      userId: lostYesterday,
      date: YESTERDAY,
      hour: 20,
      outcome: "lost",
    });

    const lateYesterday = await createUser();
    await subscribe(lateYesterday);
    await insertCompletion({
      userId: lateYesterday,
      date: YESTERDAY,
      hour: 20,
      onTime: false,
    });

    const unsubscribed = await createUser();
    await insertCompletion({ userId: unsubscribed, date: YESTERDAY, hour: 20 });

    const claimed = await createUser();
    await subscribe(claimed);
    await insertCompletion({ userId: claimed, date: YESTERDAY, hour: 20 });
    await claimNudgeSend(ctx.db, {
      userId: claimed,
      date: TODAY,
      channel: "push",
    });

    const emailClaimed = await createUser();
    await subscribe(emailClaimed);
    await insertCompletion({ userId: emailClaimed, date: YESTERDAY, hour: 20 });
    await claimNudgeSend(ctx.db, {
      userId: emailClaimed,
      date: TODAY,
      channel: "email",
    });

    const found = await listPushNudgeCandidates(ctx.db, {
      today: TODAY,
      hour: 20,
    });
    expect(found).toEqual([candidate]);

    await insertCompletion({
      userId: candidate,
      date: TODAY,
      hour: 8,
      outcome: "lost",
    });
    const stillAtRisk = await listPushNudgeCandidates(ctx.db, {
      today: TODAY,
      hour: 20,
    });
    expect(stillAtRisk).toContain(candidate);
  });

  it("T-DB-S79a: a user with several endpoints appears exactly once", async () => {
    const candidate = await createUser();
    await subscribe(candidate);
    await subscribe(candidate);
    await insertCompletion({ userId: candidate, date: YESTERDAY, hour: 20 });

    const found = await listPushNudgeCandidates(ctx.db, {
      today: TODAY,
      hour: 20,
    });
    expect(found).toEqual([candidate]);
  });
});

describe("listPushNudgeCandidates — the habitual hour (#146, ADR-0064 d1)", () => {
  it("T-DB-S80: the median of per-counted-day EARLIEST instants, floored to the hour, over the 21-day window — even counts take the lower-middle sample, one sample is enough", async () => {
    const median = await createUser();
    await subscribe(median);
    await insertCompletion({ userId: median, date: "2026-08-17", hour: 8 });
    await insertCompletion({ userId: median, date: "2026-08-18", hour: 9 });

    await ctx.db.execute(sql`
      insert into completions
        (user_id, game, date, completed_at, outcome, elapsed_ms, hints_used, guesses, on_time)
      values
        (${median}::uuid, 'sudoku', '2026-08-18'::date,
         '2026-08-18 23:00:00-03'::timestamptz, 'won', 1000, 0, null, true)
    `);
    await insertCompletion({ userId: median, date: YESTERDAY, hour: 21 });
    expect(
      await listPushNudgeCandidates(ctx.db, { today: TODAY, hour: 9 }),
    ).toEqual([median]);
    expect(
      await listPushNudgeCandidates(ctx.db, { today: TODAY, hour: 8 }),
    ).toEqual([]);
    await claimNudgeSend(ctx.db, {
      userId: median,
      date: TODAY,
      channel: "push",
    });

    const lateHabit = await createUser();
    await subscribe(lateHabit);
    await insertCompletion({
      userId: lateHabit,
      date: YESTERDAY,
      hour: 21,
      minute: 40,
    });
    expect(
      await listPushNudgeCandidates(ctx.db, { today: TODAY, hour: 21 }),
    ).toEqual([lateHabit]);
    expect(
      await listPushNudgeCandidates(ctx.db, { today: TODAY, hour: 20 }),
    ).toEqual([]);
  });

  it("T-DB-S80a: a day at today − 22 contributes no sample, today − 21 does; an even sample count takes percentile_disc's lower-middle", async () => {
    const boundary = await createUser();
    await subscribe(boundary);

    await insertCompletion({ userId: boundary, date: "2026-07-29", hour: 3 });

    await insertCompletion({ userId: boundary, date: "2026-07-30", hour: 5 });

    await insertCompletion({ userId: boundary, date: YESTERDAY, hour: 20 });

    expect(
      await listPushNudgeCandidates(ctx.db, { today: TODAY, hour: 5 }),
    ).toEqual([boundary]);
    expect(
      await listPushNudgeCandidates(ctx.db, { today: TODAY, hour: 4 }),
    ).toEqual([]);
  });
});

async function createReminderUser(
  email: string,
  overrides: { consent?: boolean; verified?: boolean } = {},
): Promise<string> {
  const inserted = await ctx.db
    .insert(users)
    .values({
      email,
      emailVerifiedAt: overrides.verified === false ? null : new Date(0),
      reminderConsentAt: overrides.consent === false ? null : new Date(0),
    })
    .returning();
  const user = inserted[0];
  if (!user) {
    throw new Error("users insert returned no row");
  }
  return user.id;
}

describe("listEmailNudgeCandidates — the email hedge (#199, ADR-0083)", () => {
  it("T-DB-S92: reminder consent + verified email + no subscription + at risk at the habitual hour ⇒ one {userId, email}; an earlier hour or a counted today excludes", async () => {
    const userId = await createReminderUser("ana@example.org");
    await insertCompletion({ userId, date: YESTERDAY, hour: 20 });

    const doneToday = await createReminderUser("bia@example.org");
    await insertCompletion({ userId: doneToday, date: YESTERDAY, hour: 20 });
    await insertCompletion({ userId: doneToday, date: TODAY, hour: 9 });

    expect(
      await listEmailNudgeCandidates(ctx.db, { today: TODAY, hour: 20 }),
    ).toEqual([{ userId, email: "ana@example.org" }]);
    expect(
      await listEmailNudgeCandidates(ctx.db, { today: TODAY, hour: 19 }),
    ).toEqual([]);
  });

  it("T-DB-S93: the hedge (Q1 = 1a) — a consent holder with a push subscription is a push candidate and never an email candidate", async () => {
    const userId = await createReminderUser("ana@example.org");
    await subscribe(userId);
    await insertCompletion({ userId, date: YESTERDAY, hour: 20 });

    const args = { today: TODAY, hour: 20 };
    expect(await listEmailNudgeCandidates(ctx.db, args)).toEqual([]);
    expect(await listPushNudgeCandidates(ctx.db, args)).toEqual([userId]);
  });

  it("T-DB-S94: no consent, an unverified email, and a merge tombstone (consent kept, email nulled) are never candidates", async () => {
    const noConsent = await createReminderUser("a@example.org", {
      consent: false,
    });
    const unverified = await createReminderUser("b@example.org", {
      verified: false,
    });
    const tombstone = await createReminderUser("c@example.org");
    await ctx.db.execute(
      sql`update users set email = null, email_verified_at = null where id = ${tombstone}::uuid`,
    );
    for (const userId of [noConsent, unverified, tombstone]) {
      await insertCompletion({ userId, date: YESTERDAY, hour: 20 });
    }

    expect(
      await listEmailNudgeCandidates(ctx.db, { today: TODAY, hour: 20 }),
    ).toEqual([]);
  });

  it("T-DB-S95: a ledger row on either channel blocks the email arm", async () => {
    const emailed = await createReminderUser("a@example.org");
    const pushed = await createReminderUser("b@example.org");
    for (const userId of [emailed, pushed]) {
      await insertCompletion({ userId, date: YESTERDAY, hour: 20 });
    }
    await claimNudgeSend(ctx.db, {
      userId: emailed,
      date: TODAY,
      channel: "email",
    });
    await claimNudgeSend(ctx.db, {
      userId: pushed,
      date: TODAY,
      channel: "push",
    });

    expect(
      await listEmailNudgeCandidates(ctx.db, { today: TODAY, hour: 20 }),
    ).toEqual([]);
  });
});

describe("a missed habitual hour is caught up (#32, ADR-0163)", () => {
  it("T-DB-S161: both arms find an unclaimed player at every later hour of the day, and at no earlier one", async () => {
    const pushed = await createUser();
    await subscribe(pushed);
    await insertCompletion({ userId: pushed, date: YESTERDAY, hour: 20 });
    const emailed = await createReminderUser("a@example.org");
    await insertCompletion({ userId: emailed, date: YESTERDAY, hour: 20 });

    const pushHours: number[] = [];
    const emailHours: number[] = [];
    for (let hour = 0; hour < 24; hour += 1) {
      const args = { today: TODAY, hour };
      if ((await listPushNudgeCandidates(ctx.db, args)).includes(pushed)) {
        pushHours.push(hour);
      }
      if ((await listEmailNudgeCandidates(ctx.db, args)).length > 0) {
        emailHours.push(hour);
      }
    }
    expect(pushHours).toEqual([20, 21, 22, 23]);
    expect(emailHours).toEqual([20, 21, 22, 23]);
  });

  it("T-DB-S162: a claim on either channel blocks both arms for the rest of the day, not the next one", async () => {
    for (const channel of ["push", "email"] as const) {
      const pushed = await createUser();
      await subscribe(pushed);
      const emailed = await createReminderUser(`${channel}@example.org`);
      for (const userId of [pushed, emailed]) {
        await insertCompletion({ userId, date: YESTERDAY, hour: 20 });
        await claimNudgeSend(ctx.db, { userId, date: YESTERDAY, channel });
      }
      const args = { today: TODAY, hour: 21 };
      expect(await listPushNudgeCandidates(ctx.db, args)).toEqual([pushed]);
      expect(await listEmailNudgeCandidates(ctx.db, args)).toHaveLength(1);

      for (const userId of [pushed, emailed]) {
        await claimNudgeSend(ctx.db, { userId, date: TODAY, channel });
      }
      expect(await listPushNudgeCandidates(ctx.db, args)).toEqual([]);
      expect(await listEmailNudgeCandidates(ctx.db, args)).toEqual([]);
    }
  });

  it("T-DB-S163: a player the push arm did not reach passes the email arm despite the push claim, but not despite an email claim", async () => {
    const unreached = await createReminderUser("a@example.org");
    const reached = await createReminderUser("b@example.org");
    for (const userId of [unreached, reached]) {
      await insertCompletion({ userId, date: YESTERDAY, hour: 20 });
      await claimNudgeSend(ctx.db, { userId, date: TODAY, channel: "push" });
    }
    const args = { today: TODAY, hour: 20, unreachedByPush: [unreached] };

    expect(await listEmailNudgeCandidates(ctx.db, args)).toEqual([
      { userId: unreached, email: "a@example.org" },
    ]);

    await claimNudgeSend(ctx.db, {
      userId: unreached,
      date: TODAY,
      channel: "email",
    });
    expect(await listEmailNudgeCandidates(ctx.db, args)).toEqual([]);
  });
});

describe("readTickInstant (#146, ADR-0068 d3)", () => {
  it("T-DB-S81: one statement answers an ISO SP date and an hour in 0..23 — the one real-clock test, range-only assertions", async () => {
    const instant = await readTickInstant(ctx.db);
    expect(instant.today).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    expect(Number.isInteger(instant.hour)).toBe(true);
    expect(instant.hour).toBeGreaterThanOrEqual(0);
    expect(instant.hour).toBeLessThanOrEqual(23);
  });
});
