import {
  attachConfirmResponseSchema,
  attachConfirmSchema,
  nativeAttachConfirmResponseSchema,
} from "@miolos/core";
import type { NextRequest } from "next/server";

import { completeAttach } from "../../../src/attach/complete";
import { claimAttachToken } from "../../../src/attach/service";
import {
  corsHeaders,
  isJsonContentType,
  preflightResponse,
} from "../../../src/cors";
import { parseJsonBody } from "../../../src/http/json-body";
import { appResponse, errorResponse } from "../../../src/http/responses";
import { getDb } from "../../../src/db";
import { buildSessionCookie } from "../../../src/session/cookie";
import { crossSiteRefused } from "../../../src/session/origin-guard";
import { presentedSession } from "../../../src/session/presented";
import { requireUserId } from "../../../src/session/service";
import { hashSessionToken } from "../../../src/session/token";

export const dynamic = "force-dynamic";

export function OPTIONS(): Response {
  return preflightResponse();
}

export async function POST(request: NextRequest): Promise<Response> {
  if (crossSiteRefused(request)) {
    return errorResponse(403, "cross-site");
  }

  if (!isJsonContentType(request.headers.get("content-type"))) {
    return errorResponse(415, "unsupported-media-type");
  }

  const db = getDb();
  const { carrier, token: presented } = presentedSession(request);
  if (carrier === "bearer" && !(await requireUserId(db, presented))) {
    return errorResponse(401, "no-session");
  }

  const parsed = await parseJsonBody(request, attachConfirmSchema);
  if (!parsed.success) {
    return errorResponse(400, "invalid-body");
  }

  const claimed = await claimAttachToken(
    db,
    await hashSessionToken(parsed.data.token),
  );
  if (!claimed) {
    return errorResponse(410, "invalid-or-expired");
  }

  const completed = await completeAttach(db, claimed, presented);
  if (completed.failure) {
    return completed.failure;
  }
  const { merged, sessionToken } = completed;

  if (carrier === "bearer") {
    return appResponse(
      nativeAttachConfirmResponseSchema.parse({ merged, sessionToken }),
    );
  }
  const response = Response.json(
    attachConfirmResponseSchema.parse({ merged }),
    { headers: corsHeaders({ credentials: true }) },
  );
  response.headers.append("Set-Cookie", buildSessionCookie(sessionToken));
  return response;
}
