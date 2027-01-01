import { accountUnlinkGoogleResponseSchema } from "@miolos/core";
import { apiBaseUrl, apiConfirm } from "@miolos/play/api/client";

const ABSENCE =
  "Google calls skipped, the settings screen hides the Google card";

export function googleStartUrl(): string | undefined {
  const base = apiBaseUrl(ABSENCE);
  return base === undefined ? undefined : `${base}/auth/google/start`;
}

export async function unlinkGoogle(): Promise<boolean> {
  return await apiConfirm(
    "/account/unlink-google",
    accountUnlinkGoogleResponseSchema,
    "no-google",
    ABSENCE,
  );
}
