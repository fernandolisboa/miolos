import {
  attachConfirmCodeSchema,
  nativeAttachConfirmResponseSchema,
} from "@miolos/core";
import type { NextRequest } from "next/server";

import { hashSignInCode } from "../../../src/attach/code";
import { completeAttach } from "../../../src/attach/complete";
import { claimCode } from "../../../src/attach/service";
import { appResponse, errorResponse } from "../../../src/http/responses";
import { writePreamble } from "../../../src/http/write-preamble";
import { bearerToken } from "../../../src/session/presented";

export const dynamic = "force-dynamic";

export async function POST(request: NextRequest): Promise<Response> {
  const context = await writePreamble(request, attachConfirmCodeSchema, {
    tokenOf: bearerToken,
  });
  if (context.failure) {
    return context.failure;
  }
  const { db, userId, token, body } = context;

  const claimed = await claimCode(
    db,
    userId,
    await hashSignInCode(userId, body.code),
  );
  if (claimed === "wrong") {
    return errorResponse(422, "wrong-code");
  }
  if (claimed === "none") {
    return errorResponse(410, "invalid-or-expired");
  }

  const completed = await completeAttach(db, claimed, token);
  if (completed.failure) {
    return completed.failure;
  }
  const { merged, sessionToken } = completed;
  return appResponse(
    nativeAttachConfirmResponseSchema.parse({ merged, sessionToken }),
  );
}
