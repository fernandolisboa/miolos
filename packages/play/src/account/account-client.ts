import {
  accountDetachEmailResponseSchema,
  accountGoogleResponseSchema,
  accountStateResponseSchema,
  reminderConsentResponseSchema,
  type AccountGoogleResponse,
  type AccountStateResponse,
} from "@miolos/core";

import { apiConfirm, apiGet, apiPostParsed } from "../api/client";

const ABSENCE =
  "account calls skipped, the settings screen shows its neutral fallback";

export async function fetchAccountState(): Promise<
  AccountStateResponse | undefined
> {
  return await apiGet("/account/state", accountStateResponseSchema, ABSENCE);
}

export async function setReminderConsent(
  granted: boolean,
): Promise<boolean | undefined> {
  const response = await apiPostParsed(
    "/account/reminder-consent",
    { granted },
    reminderConsentResponseSchema,
    ABSENCE,
  );
  return response?.reminderConsent;
}

export async function detachAccountEmail(): Promise<boolean> {
  return await apiConfirm(
    "/account/detach-email",
    accountDetachEmailResponseSchema,
    "no-email",
    ABSENCE,
  );
}

export async function fetchGoogleState(): Promise<
  AccountGoogleResponse["google"] | undefined
> {
  const response = await apiGet(
    "/account/google",
    accountGoogleResponseSchema,
    ABSENCE,
  );
  return response?.google;
}
