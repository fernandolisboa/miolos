import {
  computeStreak,
  NATIVE_PUSH_PLATFORMS,
  pushNudgePayloadSchema,
  streakReminderSchema,
  type CronNotifyResponse,
  type NativePushPlatform,
  type PushNudgePayload,
} from "@miolos/core";
import type { Db } from "@miolos/db";
import {
  claimNudgeSend,
  listCompletionsForStreak,
  listEmailNudgeCandidates,
  listPushNudgeCandidates,
} from "@miolos/db/user";

import type { ReminderSend } from "../email/transport";
import {
  listNativeTokens,
  listSubscriptions,
  PUSH_SUBSCRIPTION_CEILING,
  pruneNativeToken,
  pruneSubscription,
} from "../push/service";
import { nudgeCopy } from "./copy";
import type { NativeSenders, NudgeSend, SendResult } from "./transport";

type Tick = {
  today: string;
  hour: number;
  nativePlatforms: NativePushPlatform[];
};
type PushSenders = { sendPush: NudgeSend; sendNative: NativeSenders };

type Endpoint = {
  send: (payload: PushNudgePayload) => Promise<SendResult>;
  prune: () => Promise<void>;
};

async function listEndpoints(
  db: Db,
  userId: string,
  { sendPush, sendNative }: PushSenders,
): Promise<Endpoint[]> {
  const web = (await listSubscriptions(db, userId)).map((subscription) => ({
    send: (payload: PushNudgePayload) => sendPush(subscription, payload),
    prune: () => pruneSubscription(db, subscription.endpoint),
  }));
  const native = (await listNativeTokens(db, userId)).flatMap(
    ({ platform, token }) => {
      const send = sendNative[platform];
      return send
        ? {
            send: (payload: PushNudgePayload) => send(token, payload),
            prune: () => pruneNativeToken(db, token),
          }
        : [];
    },
  );
  return [...web, ...native.slice(0, PUSH_SUBSCRIPTION_CEILING)];
}

async function streakOf(
  db: Db,
  userId: string,
  today: string,
): Promise<number> {
  const rows = await listCompletionsForStreak(db, userId);
  return computeStreak(rows, today).streak;
}

async function runPushArm(
  db: Db,
  tick: Tick,
  senders: PushSenders,
): Promise<{ counts: CronNotifyResponse["push"]; unreached: string[] }> {
  const candidates = await listPushNudgeCandidates(db, tick);
  let claimed = 0;
  let sent = 0;
  let pruned = 0;
  let failed = 0;
  const unreached: string[] = [];

  for (const userId of candidates) {
    try {
      const owns = await claimNudgeSend(db, {
        userId,
        date: tick.today,
        channel: "push",
      });
      if (!owns) {
        continue;
      }
      claimed += 1;

      const streak = await streakOf(db, userId, tick.today);
      const payload = pushNudgePayloadSchema.parse(nudgeCopy(streak));

      let gone = 0;
      const endpoints = await listEndpoints(db, userId, senders);
      for (const endpoint of endpoints) {
        const result = await endpoint.send(payload);
        if (result === "sent") {
          sent += 1;
        } else if (result === "gone") {
          gone += 1;
          try {
            await endpoint.prune();
            pruned += 1;
          } catch {
            // A failed query quotes its parameters, here the phone's token.
            console.error(`cron-notify: could not prune for ${userId}`);
          }
        } else {
          failed += 1;
        }
      }
      if (gone === endpoints.length) {
        unreached.push(userId);
      }
    } catch (thrown) {
      console.error(`cron-notify: candidate ${userId} failed`, thrown);
      failed += 1;
    }
  }

  return {
    counts: { candidates: candidates.length, claimed, sent, pruned, failed },
    unreached,
  };
}

async function runEmailArm(
  db: Db,
  tick: Tick & { unreachedByPush: string[] },
  send: ReminderSend,
): Promise<CronNotifyResponse["email"]> {
  const candidates = await listEmailNudgeCandidates(db, tick);
  let claimed = 0;
  let sent = 0;
  let failed = 0;

  for (const { userId, email } of candidates) {
    try {
      const owns = await claimNudgeSend(db, {
        userId,
        date: tick.today,
        channel: "email",
      });
      if (!owns) {
        continue;
      }
      claimed += 1;

      const streak = await streakOf(db, userId, tick.today);
      if (await send(streakReminderSchema.parse({ to: email, streak }))) {
        sent += 1;
      } else {
        failed += 1;
      }
    } catch (thrown) {
      console.error(`cron-notify: email candidate ${userId} failed`, thrown);
      failed += 1;
    }
  }

  return { candidates: candidates.length, claimed, sent, failed };
}

export async function runNotifyTick(
  db: Db,
  args: {
    today: string;
    hour: number;
    sendEmail: ReminderSend;
  } & PushSenders,
): Promise<CronNotifyResponse> {
  const { today, hour, sendNative, sendEmail } = args;
  const nativePlatforms = NATIVE_PUSH_PLATFORMS.filter(
    (platform) => sendNative[platform],
  );
  const tick = { today, hour, nativePlatforms };
  const push = await runPushArm(db, tick, args);
  const email = await runEmailArm(
    db,
    { ...tick, unreachedByPush: push.unreached },
    sendEmail,
  );
  return { push: push.counts, email };
}
