import { attachRequestResponseSchema, type AttachRequest } from "@miolos/core";

import { apiPostRaw, parseJsonResponse } from "../api/client";

export const ATTACH_ABSENCE = "attach calls skipped, the prompt stays absent";

export type AttachRequestResult =
  "sent" | "rate-limited" | "already-attached" | undefined;

export async function requestAttach(
  path: "/attach/request" | "/attach/request-code",
  body: AttachRequest,
): Promise<AttachRequestResult> {
  const response = await apiPostRaw(path, body, ATTACH_ABSENCE);
  if (response?.status === 429) {
    return "rate-limited";
  }
  if (response?.status === 409) {
    return "already-attached";
  }
  return response?.ok &&
    (await parseJsonResponse(response, attachRequestResponseSchema))
    ? "sent"
    : undefined;
}
