import type { Db } from "@miolos/db";
import type { NextRequest } from "next/server";

import { isJsonContentType } from "../cors";
import { getDb } from "../db";
import { errorResponse } from "./responses";
import { crossSiteRefused } from "../session/origin-guard";
import { presentedToken } from "../session/presented";
import { requireUserId } from "../session/service";

export type BodySchema<T> = {
  safeParse(raw: unknown): { success: true; data: T } | { success: false };
};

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
  | { failure?: undefined; db: Db; userId: string; body: T }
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

  const db = getDb();
  const userId = await requireUserId(db, tokenOf(request));
  if (!userId) {
    return { failure: errorResponse(401, "no-session") };
  }

  let raw: unknown;
  try {
    raw = await request.json();
  } catch {
    return { failure: errorResponse(400, "invalid-body") };
  }
  const parsed = schema.safeParse(raw);
  if (!parsed.success) {
    return { failure: errorResponse(400, "invalid-body") };
  }

  return { db, userId, body: parsed.data };
}
