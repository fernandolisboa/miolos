import {
  apiErrorResponseSchema,
  attachRequestSchema,
  type AttachRequest,
} from "@miolos/core";
import { parseJsonResponse } from "@miolos/play/api/client";
import {
  requestAttach,
  type AttachRequestResult,
} from "@miolos/play/attach/request-attach";
import { rereadDayTruth } from "@miolos/play/day/day-truth";
import type { HttpResponse } from "@miolos/play/platform";
import { flushPendingCompletions } from "@miolos/play/play/sync";
import { resyncSettings } from "@miolos/play/settings/account-sync";
import { readSyncState } from "@miolos/play/settings/sync-state";
import { z } from "zod";

import { exchangeSession } from "../platform/session";
import { readStored, removeStored, writeStored } from "../platform/stored-json";

const KEY = "miolos:sign-in";
const CODE_LASTS_MS = 30 * 60_000;

const sentCodeSchema = attachRequestSchema.extend({ sentAt: z.number() });

// The code sent and not yet used, kept for when the phone closes the app behind the mail.
export function readSentCode(): AttachRequest | undefined {
  const stored = readStored(KEY, sentCodeSchema);
  if (stored !== undefined) {
    const { sentAt, ...request } = stored;
    const age = Date.now() - sentAt;
    if (age >= 0 && age < CODE_LASTS_MS) {
      return request;
    }
  }
  forgetSentCode();
  return undefined;
}

export function forgetSentCode(): void {
  removeStored(KEY);
}

export async function requestCode(
  request: AttachRequest,
): Promise<AttachRequestResult> {
  const result = await requestAttach("/attach/request-code", request);
  if (result === "sent") {
    writeStored(KEY, { ...request, sentAt: Date.now() });
  } else if (result === "already-attached") {
    forgetSentCode();
  }
  return result;
}

export type SignInRefusal = "wrong" | "expired" | "two-accounts" | "failed";
export type SignIn = "merged" | "attached" | "already-attached" | SignInRefusal;

export async function signIn(code: string): Promise<SignIn> {
  const exchange = await exchangeSession(code, forgetSentCode);
  if (exchange === undefined) {
    return "failed";
  }
  if ("refused" in exchange) {
    return await refusal(exchange.refused);
  }
  rereadDayTruth();
  void flushPendingCompletions();
  if (readSyncState().on) {
    void resyncSettings();
  }
  return exchange.merged ? "merged" : "attached";
}

async function refusal(response: HttpResponse): Promise<SignIn> {
  if (response.status === 422) {
    return "wrong";
  }
  if (response.status === 410) {
    return "expired";
  }
  const said = await parseJsonResponse(response, apiErrorResponseSchema);
  switch (said?.error) {
    case "sign-in-attached":
      return "two-accounts";
    case "email-already-attached":
      forgetSentCode();
      return "already-attached";
    default:
      return "failed";
  }
}
