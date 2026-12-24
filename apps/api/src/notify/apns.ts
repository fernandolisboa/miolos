import { connect, type ClientHttp2Session } from "node:http2";
import { text } from "node:stream/consumers";

import { apnsErrorSchema, type PushNudgePayload } from "@miolos/core";

import { apnsKey } from "../push/config";
import { nowSeconds, signedJwt } from "./signed-jwt";
import {
  NUDGE_LIFE_SECONDS,
  SEND_TIMEOUT_MS,
  type NativeSend,
} from "./transport";

const APNS_ORIGIN = "https://api.push.apple.com";
const APP_ID = "app.miolos";
const DEAD_TOKEN_REASONS = ["Unregistered", "ExpiredToken"];

export async function openApns(): Promise<
  { send: NativeSend; close: () => void } | undefined
> {
  const key = apnsKey();
  if (!key) {
    return undefined;
  }
  const jwt = await signedJwt(
    key.privateKey,
    { alg: "ES256", kid: key.keyId },
    { iss: key.teamId, iat: nowSeconds() },
  );
  let session: ClientHttp2Session | undefined;

  function liveSession(): ClientHttp2Session {
    // Apple ends a session with GOAWAY, which closes it without an error.
    if (!session || session.closed || session.destroyed) {
      session = connect(APNS_ORIGIN);
      // With no listener, a dropped connection would crash the function.
      session.on("error", () => {});
    }
    return session;
  }

  async function post(token: string, { title, body }: PushNudgePayload) {
    const stream = liveSession().request(
      {
        ":method": "POST",
        ":path": `/3/device/${token}`,
        authorization: `bearer ${jwt}`,
        "apns-topic": APP_ID,
        "apns-push-type": "alert",
        "apns-priority": "10",
        "apns-expiration": String(nowSeconds() + NUDGE_LIFE_SECONDS),
      },
      { signal: AbortSignal.timeout(SEND_TIMEOUT_MS) },
    );
    let status: number | undefined;
    stream.on("response", (headers) => {
      status = headers[":status"];
    });
    stream.end(
      JSON.stringify({ aps: { alert: { title, body }, sound: "default" } }),
    );
    return { answer: await text(stream), status };
  }

  return {
    send: async (token, payload) => {
      try {
        const { status, answer } = await post(token, payload);
        if (status === 200) {
          return "sent";
        }
        const reason = reasonIn(answer);
        if (status === 410 && DEAD_TOKEN_REASONS.includes(reason)) {
          return "gone";
        }
        console.error("apns: not sent", status, reason);
      } catch (thrown) {
        console.error("apns: not sent", thrown);
        session?.destroy();
      }
      return "failed";
    },
    close: () => session?.destroy(),
  };
}

function reasonIn(answer: string): string {
  try {
    return apnsErrorSchema.parse(JSON.parse(answer)).reason;
  } catch {
    return "unreadable answer";
  }
}
