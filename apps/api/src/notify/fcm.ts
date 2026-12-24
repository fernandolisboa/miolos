import {
  fcmAccessTokenResponseSchema,
  fcmErrorSchema,
  REMINDER_CHANNEL_ID,
  type FcmServiceAccount,
} from "@miolos/core";

import { GOOGLE_TOKEN_ENDPOINT } from "../google/oauth";
import { fcmAccount } from "../push/config";
import { nowSeconds, signedJwt } from "./signed-jwt";
import {
  NUDGE_LIFE_SECONDS,
  SEND_TIMEOUT_MS,
  type NativeSend,
} from "./transport";

async function fetchAccessToken(account: FcmServiceAccount): Promise<string> {
  const iat = nowSeconds();
  const assertion = await signedJwt(
    account.private_key,
    { alg: "RS256", typ: "JWT" },
    {
      iss: account.client_email,
      scope: "https://www.googleapis.com/auth/firebase.messaging",
      aud: GOOGLE_TOKEN_ENDPOINT,
      iat,
      exp: iat + 3600,
    },
  );
  const response = await fetch(GOOGLE_TOKEN_ENDPOINT, {
    method: "POST",
    body: new URLSearchParams({
      grant_type: "urn:ietf:params:oauth:grant-type:jwt-bearer",
      assertion,
    }),
    signal: AbortSignal.timeout(SEND_TIMEOUT_MS),
  });
  if (!response.ok) {
    throw new Error(`Google answered ${response.status} to the token request`);
  }
  return fcmAccessTokenResponseSchema.parse(await response.json()).access_token;
}

export async function openFcm(): Promise<{ send: NativeSend } | undefined> {
  const account = fcmAccount();
  if (!account) {
    return undefined;
  }
  const accessToken = await fetchAccessToken(account);
  const url = `https://fcm.googleapis.com/v1/projects/${account.project_id}/messages:send`;

  return {
    send: async (token, { title, body }) => {
      try {
        const response = await fetch(url, {
          method: "POST",
          headers: {
            Authorization: `Bearer ${accessToken}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            message: {
              token,
              notification: { title, body },
              android: {
                priority: "HIGH",
                ttl: `${NUDGE_LIFE_SECONDS}s`,
                notification: { channel_id: REMINDER_CHANNEL_ID },
              },
            },
          }),
          signal: AbortSignal.timeout(SEND_TIMEOUT_MS),
        });
        const answer: unknown = await response.json().catch(() => undefined);
        if (response.ok) {
          return "sent";
        }
        const codes = errorCodesIn(answer);
        if (response.status === 404 && codes.includes("UNREGISTERED")) {
          return "gone";
        }
        console.error("fcm: not sent", response.status, codes.join());
      } catch (thrown) {
        console.error("fcm: not sent", thrown);
      }
      return "failed";
    },
  };
}

function errorCodesIn(answer: unknown): string[] {
  const parsed = fcmErrorSchema.safeParse(answer);
  return parsed.success
    ? parsed.data.error.details.flatMap(({ errorCode }) => errorCode ?? [])
    : ["unreadable answer"];
}
