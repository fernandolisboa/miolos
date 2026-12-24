import {
  APP_HEADER,
  appStatusResponseSchema,
  isOlderAppVersion,
  parseAppHeader,
} from "@miolos/core";
import { getRemoteConfig } from "@miolos/db/publishing";
import type { NextRequest } from "next/server";

import { getDb } from "../../../src/db";
import { readErrorResponse, readResponse } from "../../../src/http/responses";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest): Promise<Response> {
  try {
    const app = parseAppHeader(request.headers.get(APP_HEADER));
    if (!app) {
      return readErrorResponse(400, "invalid-app-header");
    }
    const config = await getRemoteConfig(getDb());
    const minimum = {
      ios: config.minimumIosVersion,
      android: config.minimumAndroidVersion,
    }[app.platform];
    return readResponse(
      appStatusResponseSchema.parse({
        updateRequired: isOlderAppVersion(app.version, minimum),
      }),
    );
  } catch {
    return readErrorResponse(500, "internal");
  }
}
