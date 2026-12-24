import type { Db } from "@miolos/db";
import type { NextRequest } from "next/server";

import { getDb } from "../db";
import { readErrorResponse, readResponse } from "./responses";
import { presentedToken } from "../session/presented";
import { requireUserId } from "../session/service";

export async function authenticatedRead(
  request: NextRequest,
  read: (db: Db, userId: string) => Promise<unknown>,
  tokenOf: (request: NextRequest) => string | undefined = presentedToken,
): Promise<Response> {
  try {
    const db = getDb();
    const userId = await requireUserId(db, tokenOf(request));
    if (!userId) {
      return readErrorResponse(401, "no-session");
    }

    return readResponse(await read(db, userId));
  } catch {
    return readErrorResponse(500, "internal");
  }
}
