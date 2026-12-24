import { telemetryChoiceResponseSchema } from "@miolos/core";
import { apiGet, apiPostParsed } from "@miolos/play/api/client";

const ABSENCE =
  "telemetry choice skipped, the settings screen shows its neutral fallback";

export async function fetchTelemetrySending(): Promise<boolean | undefined> {
  const choice = await apiGet(
    "/account/telemetry/state",
    telemetryChoiceResponseSchema,
    ABSENCE,
  );
  return choice?.sending;
}

export async function setTelemetrySending(
  sending: boolean,
): Promise<boolean | undefined> {
  const choice = await apiPostParsed(
    "/account/telemetry",
    { sending },
    telemetryChoiceResponseSchema,
    ABSENCE,
  );
  return choice?.sending;
}
