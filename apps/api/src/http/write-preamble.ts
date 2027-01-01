import type { Db } from "@miolos/db";
import type { NextRequest } from "next/server";

import { isJsonContentType } from "../cors";
import { getDb } from "../db";
import { parseJsonBody, type BodySchema } from "./json-body";
import { errorResponse } from "./responses";
import { crossSiteRefused } from "../session/origin-guard";
import { presentedToken } from "../session/presented";
import { requireUserId } from "../session/service";

export async function writePreamble<T>(
  request: NextRequest,
  schema: BodySchema<T>,
  {
    unavailable,
    tokenOf = presentedToken,
  }: {
    unavailable?: () => Response | undefined;
    tokenOf?: (request: NextRequest) => string | undefined;
  } = {},
): Promise<
  | { failure: Response }
  | {
      failure?: undefined;
      db: Db;
      userId: string;
      token: string;
      body: T;
    }
> {
  if (crossSiteRefused(request)) {
    return { failure: errorResponse(403, "cross-site") };
  }

  const refusal = unavailable?.();
  if (refusal) {
    return { failure: refusal };
  }

  if (!isJsonContentType(request.headers.get("content-type"))) {
    return { failure: errorResponse(415, "unsupported-media-type") };
  }

  // Body first, then the session: see ADR-0183.
  const parsed = await parseJsonBody(request, schema);

  const db = getDb();
  const token = tokenOf(request);
  const userId = await requireUserId(db, token);
  if (!token || !userId) {
    return { failure: errorResponse(401, "no-session") };
  }

  if (!parsed.success) {
    return { failure: errorResponse(400, "invalid-body") };
  }

  return { db, userId, token, body: parsed.data };
}
