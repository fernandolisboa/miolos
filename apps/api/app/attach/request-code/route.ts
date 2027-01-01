import { attachRequestResponseSchema, attachRequestSchema } from "@miolos/core";
import type { NextRequest } from "next/server";

import { generateSignInCode, hashSignInCode } from "../../../src/attach/code";
import {
  getAttachAccountState,
  openCode,
  reserveSend,
} from "../../../src/attach/service";
import { corsHeaders } from "../../../src/cors";
import {
  isEmailConfigured,
  sendSignInCodeEmail,
} from "../../../src/email/transport";
import { errorResponse } from "../../../src/http/responses";
import { writePreamble } from "../../../src/http/write-preamble";
import { bearerToken } from "../../../src/session/presented";

export const dynamic = "force-dynamic";

export async function POST(request: NextRequest): Promise<Response> {
  const context = await writePreamble(request, attachRequestSchema, {
    tokenOf: bearerToken,
  });
  if (context.failure) {
    return context.failure;
  }
  const { db, userId, body } = context;

  if (!isEmailConfigured()) {
    return errorResponse(503, "email-unconfigured");
  }

  const account = await getAttachAccountState(db, userId);
  if (!account) {
    return errorResponse(401, "no-session");
  }
  if (account.email !== null) {
    return errorResponse(409, "email-already-attached");
  }

  const code = generateSignInCode();
  const tokenHash = await hashSignInCode(userId, code);
  const reserved = await reserveSend(db, {
    userId,
    email: body.email,
    reminderConsent: body.reminderConsent,
    tokenHash,
    attemptsLeft: 0,
  });
  if (!reserved) {
    return errorResponse(429, "too-many-requests");
  }
  await openCode(db, tokenHash);

  try {
    await sendSignInCodeEmail({ to: body.email, code });
  } catch {
    return errorResponse(502, "email-send-failed");
  }

  return Response.json(attachRequestResponseSchema.parse({ sent: true }), {
    headers: corsHeaders({ credentials: true }),
  });
}
