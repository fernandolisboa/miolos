import type { NativePushPlatform, PushNudgePayload } from "@miolos/core";
import { generateRequestDetails } from "web-push";

export const SEND_TIMEOUT_MS = 3_000;
export const NUDGE_LIFE_SECONDS = 3_600;

export type SendResult = "sent" | "gone" | "failed";

export type NudgeSend = (
  subscription: { endpoint: string; p256dh: string; auth: string },
  payload: PushNudgePayload,
) => Promise<SendResult>;

export type NativeSend = (
  token: string,
  payload: PushNudgePayload,
) => Promise<SendResult>;

export type NativeSenders = Partial<Record<NativePushPlatform, NativeSend>>;

export const sendWebPush: NudgeSend = async (subscription, payload) => {
  const subject = process.env.VAPID_SUBJECT;
  const publicKey = process.env.VAPID_PUBLIC_KEY;
  const privateKey = process.env.VAPID_PRIVATE_KEY;
  if (!subject || !publicKey || !privateKey) {
    return "failed";
  }
  try {
    const { endpoint, method, headers, body } = generateRequestDetails(
      {
        endpoint: subscription.endpoint,
        keys: { p256dh: subscription.p256dh, auth: subscription.auth },
      },
      JSON.stringify(payload),
      {
        TTL: NUDGE_LIFE_SECONDS,
        vapidDetails: { subject, publicKey, privateKey },
      },
    );
    // web-push's own sender has no deadline for a trickled answer, see ADR-0170.
    const response = await fetch(endpoint, {
      method,
      headers,
      body: new Uint8Array(body),
      redirect: "manual",
      signal: AbortSignal.timeout(SEND_TIMEOUT_MS),
    });
    await response.body?.cancel().catch(() => {});
    if (response.ok) {
      return "sent";
    }
    if (response.status === 404 || response.status === 410) {
      return "gone";
    }
    console.error("web push: not sent", response.status);
  } catch (thrown) {
    // The message can quote the endpoint, which is a secret address.
    console.error(
      "web push: not sent",
      thrown instanceof Error ? thrown.name : "unknown error",
    );
  }
  return "failed";
};
