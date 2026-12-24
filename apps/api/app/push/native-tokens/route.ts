import {
  nativePushTokenSchema,
  pushSubscribeResponseSchema,
  pushUnsubscribeResponseSchema,
} from "@miolos/core";
import type { NextRequest } from "next/server";

import { errorResponse } from "../../../src/http/responses";
import { writePreamble } from "../../../src/http/write-preamble";
import { isNativePushConfigured } from "../../../src/push/config";
import {
  deleteNativeToken,
  upsertNativeToken,
} from "../../../src/push/service";
import { reportOptIn } from "../../../src/telemetry/opt-in";

export const dynamic = "force-dynamic";

export async function POST(request: NextRequest): Promise<Response> {
  try {
    const context = await writePreamble(request, nativePushTokenSchema);
    if (context.failure) {
      return context.failure;
    }
    const { db, userId, body } = context;
    if (!isNativePushConfigured(body.platform)) {
      return errorResponse(503, "push-not-configured");
    }

    const { stored, inserted } = await upsertNativeToken(db, userId, body);
    if (!stored) {
      return errorResponse(429, "too-many-requests");
    }
    if (inserted) {
      reportOptIn(db, userId);
    }

    return Response.json(
      pushSubscribeResponseSchema.parse({ subscribed: true }),
    );
  } catch {
    return errorResponse(500, "internal");
  }
}

export async function DELETE(request: NextRequest): Promise<Response> {
  try {
    const context = await writePreamble(request, nativePushTokenSchema);
    if (context.failure) {
      return context.failure;
    }

    await deleteNativeToken(context.db, context.userId, context.body.token);

    return Response.json(
      pushUnsubscribeResponseSchema.parse({ removed: true }),
    );
  } catch {
    return errorResponse(500, "internal");
  }
}
