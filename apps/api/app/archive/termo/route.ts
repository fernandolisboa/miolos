import { dailyTermoResponseSchema } from "@miolos/core";

import { archiveRoute } from "../../../src/archive-route";

export const dynamic = "force-dynamic";

export const GET = archiveRoute("termo", dailyTermoResponseSchema);
