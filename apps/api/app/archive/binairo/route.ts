import { dailyBinairoResponseSchema } from "@miolos/core";

import { archiveRoute } from "../../../src/archive-route";

export const dynamic = "force-dynamic";

export const GET = archiveRoute("binairo", dailyBinairoResponseSchema);
