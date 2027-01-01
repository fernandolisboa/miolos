import {
  nativeSessionEndResponseSchema,
  nativeSessionEndSchema,
  nativeSessionResponseSchema,
} from "@miolos/core";
import type { NextRequest } from "next/server";

import { corsHeaders } from "../../../src/cors";
import { getDb } from "../../../src/db";
import { appResponse, errorResponse } from "../../../src/http/responses";
import { writePreamble } from "../../../src/http/write-preamble";
import { crossSiteRefused } from "../../../src/session/origin-guard";
import { bearerToken } from "../../../src/session/presented";
import { mintSession, signOut } from "../../../src/session/service";
import {
  generateSessionToken,
  hashSessionToken,
} from "../../../src/session/token";

export const dynamic = "force-dynamic";

export async function POST(request: NextRequest): Promise<Response> {
  if (crossSiteRefused(request)) {
    return new Response(null, { status: 403 });
  }
  const sessionToken = generateSessionToken();
  const minted = await mintSession(
    getDb(),
    await hashSessionToken(sessionToken),
  );
  return appResponse(
    nativeSessionResponseSchema.parse({ ...minted, sessionToken }),
  );
}

export async function DELETE(request: NextRequest): Promise<Response> {
  const context = await writePreamble(request, nativeSessionEndSchema, {
    tokenOf: bearerToken,
  });
  if (context.failure) {
    return context.failure;
  }
  if (!(await signOut(context.db, await hashSessionToken(context.token)))) {
    return errorResponse(409, "no-email");
  }
  return Response.json(nativeSessionEndResponseSchema.parse({ ended: true }), {
    headers: corsHeaders({ credentials: true }),
  });
}
