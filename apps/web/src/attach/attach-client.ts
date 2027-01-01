import {
  apiErrorResponseSchema,
  attachConfirmResponseSchema,
  attachStateResponseSchema,
  type AttachConfirmResponse,
  type AttachRequest,
  type AttachStateResponse,
} from "@miolos/core";
import {
  apiGet,
  apiPost,
  apiPostRaw,
  parseJsonResponse,
} from "@miolos/play/api/client";
import {
  ATTACH_ABSENCE,
  requestAttach,
  type AttachRequestResult,
} from "@miolos/play/attach/request-attach";

export async function fetchAttachState(): Promise<
  AttachStateResponse | undefined
> {
  return await apiGet(
    "/attach/state",
    attachStateResponseSchema,
    ATTACH_ABSENCE,
  );
}

export async function requestAttachLink(
  body: AttachRequest,
): Promise<AttachRequestResult> {
  return await requestAttach("/attach/request", body);
}

export type AttachConfirmResult =
  | AttachConfirmResponse
  | "invalid-or-expired"
  | "conflict"
  | ConfirmRefusal
  | undefined;

const confirmRefusals = ["sign-in-attached", "other-browser"] as const;
type ConfirmRefusal = (typeof confirmRefusals)[number];

export async function confirmAttach(
  token: string,
): Promise<AttachConfirmResult> {
  const response = await apiPostRaw(
    "/attach/confirm",
    { token },
    ATTACH_ABSENCE,
  );
  if (response === undefined) {
    return undefined;
  }
  try {
    if (response.status === 410) {
      return "invalid-or-expired";
    }
    if (response.status === 409) {
      const refusal = await parseJsonResponse(response, apiErrorResponseSchema);
      return (
        confirmRefusals.find((known) => known === refusal?.error) ?? "conflict"
      );
    }
    if (!response.ok) {
      return undefined;
    }
    const parsed = attachConfirmResponseSchema.safeParse(await response.json());
    return parsed.success ? parsed.data : undefined;
  } catch {
    return undefined;
  }
}

export async function dismissAttachPrompt(): Promise<boolean> {
  return await apiPost("/attach/dismiss", {}, ATTACH_ABSENCE);
}
