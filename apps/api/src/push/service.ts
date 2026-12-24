import type { NativePushPlatform, NativePushToken } from "@miolos/core";
import { eq, pushSubscriptions, sql, users, type Db } from "@miolos/db";
import { nativePushTokens } from "@miolos/db/user";

export const PUSH_SUBSCRIPTION_CEILING = 10;

type Stored = { stored: boolean; inserted: boolean };

// `details` fills the columns between user_id and created_at, in table order.
async function storeUnderCeiling(
  db: Db,
  table: typeof pushSubscriptions | typeof nativePushTokens,
  key: typeof pushSubscriptions.endpoint | typeof nativePushTokens.token,
  row: { id: string; userId: string; details: Record<string, string> },
): Promise<Stored> {
  const alreadyHeld = sql`exists (
    select 1 from ${table}
    where ${key} = ${row.id} and ${table.userId} = ${row.userId}::uuid
  )`;
  const details = Object.values(row.details).map(
    (value) => sql`${value}::text`,
  );

  const upsert = db
    .insert(table)
    .select(
      sql`select ${row.id}::text, ${row.userId}::uuid, ${sql.join(details, sql`, `)}, now()
        where (
          select count(*) from ${table}
          where ${table.userId} = ${row.userId}::uuid
        ) < ${PUSH_SUBSCRIPTION_CEILING}
        or ${alreadyHeld}`,
    )
    .onConflictDoUpdate({
      target: key,
      set: {
        ...row.details,
        userId: row.userId,
        createdAt: sql`case
          when ${table.userId} = ${row.userId}
          then ${table.createdAt}
          else now() end`,
      },
    });
  // A subquery in RETURNING reads the table as it was before this statement.
  const { rows } = await db.execute(
    sql`${upsert.getSQL()} returning ${alreadyHeld} as already_held`,
  );
  return {
    stored: rows.length > 0,
    inserted: rows[0]?.["already_held"] === false,
  };
}

export function upsertSubscription(
  db: Db,
  init: { userId: string; endpoint: string; p256dh: string; auth: string },
): Promise<Stored> {
  const { endpoint, userId, p256dh, auth } = init;
  return storeUnderCeiling(db, pushSubscriptions, pushSubscriptions.endpoint, {
    id: endpoint,
    userId,
    details: { p256dh, auth },
  });
}

export function upsertNativeToken(
  db: Db,
  userId: string,
  { platform, token }: NativePushToken,
): Promise<Stored> {
  return storeUnderCeiling(db, nativePushTokens, nativePushTokens.token, {
    id: token,
    userId,
    details: { platform },
  });
}

export async function listSubscriptions(
  db: Db,
  userId: string,
): Promise<{ endpoint: string; p256dh: string; auth: string }[]> {
  return db
    .select({
      endpoint: pushSubscriptions.endpoint,
      p256dh: pushSubscriptions.p256dh,
      auth: pushSubscriptions.auth,
    })
    .from(pushSubscriptions)
    .where(eq(pushSubscriptions.userId, userId))
    .orderBy(sql`${pushSubscriptions.createdAt} desc`)
    .limit(PUSH_SUBSCRIPTION_CEILING);
}

export async function pruneSubscription(
  db: Db,
  endpoint: string,
): Promise<void> {
  await db
    .delete(pushSubscriptions)
    .where(eq(pushSubscriptions.endpoint, endpoint));
}

export async function deleteSubscription(
  db: Db,
  userId: string,
  endpoint: string,
): Promise<void> {
  await db.delete(pushSubscriptions).where(
    sql`${pushSubscriptions.endpoint} = ${endpoint}
          and ${pushSubscriptions.userId} = ${userId}`,
  );
}

export async function listNativeTokens(
  db: Db,
  userId: string,
): Promise<{ platform: NativePushPlatform; token: string }[]> {
  return db
    .select({
      platform: nativePushTokens.platform,
      token: nativePushTokens.token,
    })
    .from(nativePushTokens)
    .where(eq(nativePushTokens.userId, userId))
    .orderBy(sql`${nativePushTokens.createdAt} desc`);
}

export async function pruneNativeToken(db: Db, token: string): Promise<void> {
  await db.delete(nativePushTokens).where(eq(nativePushTokens.token, token));
}

export async function deleteNativeToken(
  db: Db,
  userId: string,
  token: string,
): Promise<void> {
  await db
    .delete(nativePushTokens)
    .where(
      sql`${nativePushTokens.token} = ${token} and ${nativePushTokens.userId} = ${userId}`,
    );
}

export async function getPushAccountState(
  db: Db,
  userId: string,
): Promise<{ pushPromptDismissedAt: Date | null } | undefined> {
  const rows = await db
    .select({ pushPromptDismissedAt: users.pushPromptDismissedAt })
    .from(users)
    .where(eq(users.id, userId));
  return rows[0];
}

export async function dismissPushPrompt(db: Db, userId: string): Promise<void> {
  await db
    .update(users)
    .set({ pushPromptDismissedAt: sql`now()`, updatedAt: sql`now()` })
    .where(
      sql`${users.id} = ${userId} and ${users.pushPromptDismissedAt} is null`,
    );
}
