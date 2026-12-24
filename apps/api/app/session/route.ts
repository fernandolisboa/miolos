import { sessionResponseSchema, type SessionResponse } from "@miolos/core";
import type { NextRequest } from "next/server";

import { corsHeaders, preflightResponse } from "../../src/cors";
import { getDb } from "../../src/db";
import { errorResponse } from "../../src/http/responses";
import { buildSessionCookie } from "../../src/session/cookie";
import { crossSiteRefused } from "../../src/session/origin-guard";
import { presentedSession } from "../../src/session/presented";
import { mintSession, resolveSession } from "../../src/session/service";
import {
  generateSessionToken,
  hashSessionToken,
} from "../../src/session/token";

export const dynamic = "force-dynamic";

export function OPTIONS(): Response {
  return preflightResponse();
}

export async function POST(request: NextRequest): Promise<Response> {
  if (crossSiteRefused(request)) {
    return new Response(null, { status: 403 });
  }
  const db = getDb();
  const { carrier, token: presented } = presentedSession(request);
  if (presented) {
    const resolved = await resolveSession(
      db,
      await hashSessionToken(presented),
    );
    if (resolved) {
      return sessionResponse(
        resolved,
        carrier === "cookie" ? presented : undefined,
      );
    }
  }
  if (carrier === "bearer") {
    return errorResponse(401, "no-session");
  }
  const token = generateSessionToken();
  const minted = await mintSession(db, await hashSessionToken(token));
  return sessionResponse(minted, token);
}

function sessionResponse(
  body: SessionResponse,
  cookieToSet?: string,
): Response {
  const response = Response.json(sessionResponseSchema.parse(body), {
    headers: corsHeaders({ credentials: true }),
  });
  if (cookieToSet !== undefined) {
    response.headers.append("Set-Cookie", buildSessionCookie(cookieToSet));
  }
  return response;
}
