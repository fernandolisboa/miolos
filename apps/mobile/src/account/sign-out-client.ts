import {
  apiErrorResponseSchema,
  nativeSessionEndResponseSchema,
} from "@miolos/core";
import { apiDeleteRaw, parseJsonResponse } from "@miolos/play/api/client";

import { noteEmail, noteLeaving } from "./phone-account";

export type SignOut = "out" | "no-email" | "failed";

export async function signOut(): Promise<SignOut> {
  noteLeaving();
  const response = await apiDeleteRaw(
    "/session/native",
    { confirm: true },
    "the phone cannot sign out",
  );
  if (response === undefined || response.status >= 500) {
    return "failed";
  }
  if (response.ok) {
    return (await parseJsonResponse(
      response,
      nativeSessionEndResponseSchema,
    )) === undefined
      ? "failed"
      : "out";
  }
  const refusal = await parseJsonResponse(response, apiErrorResponseSchema);
  if (response.status === 401 && refusal?.error === "no-session") {
    return "out";
  }
  const noEmail = response.status === 409 && refusal?.error === "no-email";
  noteEmail(!noEmail);
  return noEmail ? "no-email" : "failed";
}
