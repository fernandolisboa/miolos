import {
  accountDeleteResponseSchema,
  apiErrorResponseSchema,
} from "@miolos/core";

import { apiPostRaw, parseJsonResponse } from "../api/client";

export type AccountDeletion = "deleted" | "gone" | "failed";

export async function deleteAccount(): Promise<AccountDeletion> {
  const response = await apiPostRaw(
    "/account/delete",
    { confirm: true },
    "the account cannot be deleted",
  );
  if (response?.status === 401) {
    const refusal = await parseJsonResponse(response, apiErrorResponseSchema);
    return refusal?.error === "no-session" ? "gone" : "failed";
  }
  return response?.ok === true &&
    (await parseJsonResponse(response, accountDeleteResponseSchema)) !==
      undefined
    ? "deleted"
    : "failed";
}
