import type { SessionResponse } from "@miolos/core";
import { eq, sessions, sql, type Db } from "@miolos/db";
import { recordSeenDay } from "@miolos/db/user";

import { hashSessionToken } from "./token";

const STALE_AFTER_MS = 60 * 60 * 1000;

// `lastSeenAt` is bumped by unguarded GETs — see ADR-0022.
export async function resolveSession(
  db: Db,
  tokenHash: string,
): Promise<SessionResponse | undefined> {
  const rows = await db
    .select({ userId: sessions.userId, lastSeenAt: sessions.lastSeenAt })
    .from(sessions)
    .where(eq(sessions.tokenHash, tokenHash));
  const row = rows[0];
  if (!row) {
    return undefined;
  }
  if (Date.now() - row.lastSeenAt.getTime() >= STALE_AFTER_MS) {
    await db
      .update(sessions)
      .set({ lastSeenAt: sql`now()` })
      .where(
        sql`${sessions.tokenHash} = ${tokenHash} and ${sessions.lastSeenAt} < now() - interval '1 hour'`,
      );
  }

  await recordSeenDay(db, row.userId);
  return { userId: row.userId, created: false };
}

export async function mintSession(
  db: Db,
  tokenHash: string,
): Promise<SessionResponse> {
  // see ADR-0148: never list every users column here
  const inserted = await db.execute(
    sql`insert into users default values returning id`,
  );
  const userId = inserted.rows[0]?.["id"];
  if (typeof userId !== "string") {
    throw new Error("users insert returned no row");
  }
  await db.insert(sessions).values({ tokenHash, userId });

  await recordSeenDay(db, userId);
  return { userId, created: true };
}

export async function createSessionForUser(
  db: Db,
  tokenHash: string,
  userId: string,
): Promise<void> {
  await db.insert(sessions).values({ tokenHash, userId });

  await recordSeenDay(db, userId);
}

export async function deleteSession(db: Db, tokenHash: string): Promise<void> {
  await db.delete(sessions).where(eq(sessions.tokenHash, tokenHash));
}

export async function signOut(db: Db, tokenHash: string): Promise<boolean> {
  const { rows } = await db.execute(sql`
    delete from sessions s using users u
     where s.token_hash = ${tokenHash}
       and u.id = s.user_id and u.email is not null
    returning s.user_id
  `);
  return rows.length > 0;
}

export async function sessionExists(
  db: Db,
  tokenHash: string,
): Promise<boolean> {
  const rows = await db
    .select({ tokenHash: sessions.tokenHash })
    .from(sessions)
    .where(eq(sessions.tokenHash, tokenHash));
  return rows.length > 0;
}

export async function requireUserId(
  db: Db,
  token: string | undefined,
): Promise<string | undefined> {
  if (!token) {
    return undefined;
  }
  const resolved = await resolveSession(db, await hashSessionToken(token));
  return resolved?.userId;
}
