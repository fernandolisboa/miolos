import { nativeSessionResponseSchema } from "@miolos/core";
import type { NextRequest } from "next/server";

import { getDb } from "../../../src/db";
import { tokenResponse } from "../../../src/http/responses";
import { crossSiteRefused } from "../../../src/session/origin-guard";
import { mintSession } from "../../../src/session/service";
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
  return tokenResponse(
    nativeSessionResponseSchema.parse({ ...minted, sessionToken }),
  );
}
