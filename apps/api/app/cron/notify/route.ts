import { cronNotifyResponseSchema } from "@miolos/core";
import { readTickInstant } from "@miolos/db/user";
import type { NextRequest } from "next/server";

import { cleanupStaleTokens } from "../../../src/attach/service";
import { isAuthorized } from "../../../src/cron/auth";
import { getDb } from "../../../src/db";
import {
  isEmailConfigured,
  sendReminderEmail,
} from "../../../src/email/transport";
import { runNotifyTick } from "../../../src/notify/dispatcher";
import { openNativeSenders } from "../../../src/notify/native";
import { sendWebPush } from "../../../src/notify/transport";
import { isPushConfigured } from "../../../src/push/config";

export const dynamic = "force-dynamic";

async function sweepAttachTokens(): Promise<void> {
  try {
    await cleanupStaleTokens(getDb());
  } catch (thrown) {
    console.error("cron notify: old sign-in requests were not swept", thrown);
  }
}

export async function GET(request: NextRequest): Promise<Response> {
  if (!isAuthorized(request.headers.get("authorization"))) {
    return new Response(null, { status: 401 });
  }
  await sweepAttachTokens();
  if (!isPushConfigured() || !isEmailConfigured()) {
    return new Response(null, { status: 503 });
  }
  const db = getDb();
  const { today, hour } = await readTickInstant(db);
  const { sendNative, broken, close } = await openNativeSenders();
  try {
    const result = await runNotifyTick(db, {
      today,
      hour,
      sendPush: sendWebPush,
      sendNative,
      sendEmail: sendReminderEmail,
    });
    const native = Object.keys(sendNative);
    console.log(
      JSON.stringify({ event: "cron-notify", today, hour, native, ...result }),
    );
    return Response.json(cronNotifyResponseSchema.parse(result), {
      status: broken.length > 0 ? 500 : 200,
    });
  } finally {
    close();
  }
}
