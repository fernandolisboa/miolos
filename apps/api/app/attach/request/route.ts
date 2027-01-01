import { attachRequestResponseSchema, attachRequestSchema } from "@miolos/core";
import type { NextRequest } from "next/server";

import {
  getAttachAccountState,
  reserveLink,
} from "../../../src/attach/service";
import { corsHeaders, preflightResponse } from "../../../src/cors";
import { errorResponse } from "../../../src/http/responses";
import { writePreamble } from "../../../src/http/write-preamble";
import {
  isEmailConfigured,
  sendMagicLinkEmail,
} from "../../../src/email/transport";
import {
  generateSessionToken,
  hashSessionToken,
} from "../../../src/session/token";

export const dynamic = "force-dynamic";

export function OPTIONS(): Response {
  return preflightResponse();
}

export async function POST(request: NextRequest): Promise<Response> {
  const context = await writePreamble(request, attachRequestSchema);
  if (context.failure) {
    return context.failure;
  }
  const { db, userId, body } = context;

  const webOrigin = process.env.WEB_ORIGIN;
  if (!isEmailConfigured() || !webOrigin) {
    return errorResponse(503, "email-unconfigured");
  }

  const account = await getAttachAccountState(db, userId);
  if (!account) {
    return errorResponse(401, "no-session");
  }
  if (account.email !== null && account.email !== body.email) {
    return errorResponse(409, "email-already-attached");
  }

  const token = generateSessionToken();
  const reserved = await reserveLink(db, {
    userId,
    email: body.email,
    reminderConsent: body.reminderConsent,
    tokenHash: await hashSessionToken(token),
  });
  if (!reserved) {
    return errorResponse(429, "too-many-requests");
  }

  try {
    await sendMagicLinkEmail({
      to: body.email,
      url: `${webOrigin}/vincular?token=${token}`,
    });
  } catch {
    return errorResponse(502, "email-send-failed");
  }

  return Response.json(attachRequestResponseSchema.parse({ sent: true }), {
    headers: corsHeaders({ credentials: true }),
  });
}
