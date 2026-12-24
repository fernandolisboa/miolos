import { verify } from "node:crypto";
import { inspect } from "node:util";

import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { openFcm } from "../src/notify/fcm";
import {
  decodeJwt,
  FCM_KEYS,
  SERVICE_ACCOUNT,
  stubFcmAccount,
} from "./native-push-helpers";

const TOKEN_URL = "https://oauth2.googleapis.com/token";
const SEND_URL =
  "https://fcm.googleapis.com/v1/projects/miolos-test/messages:send";
const PAYLOAD = { title: "Miolos", body: "Jogue hoje." };
const TOKEN = "dQw4:APA91b_x-Y";

const fetchMock =
  vi.fn<(url: string, init: RequestInit) => Promise<Response>>();
let answer: () => Response;

beforeEach(() => {
  stubFcmAccount();
  answer = () => Response.json({ name: "projects/miolos-test/messages/1" });
  fetchMock
    .mockReset()
    .mockImplementation((url) =>
      Promise.resolve(
        url === TOKEN_URL
          ? Response.json({ access_token: "ya29.segredo", expires_in: 3599 })
          : answer(),
      ),
    );
  vi.stubGlobal("fetch", fetchMock);
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
});

async function open() {
  const fcm = await openFcm();
  if (!fcm) {
    throw new Error("FCM did not open");
  }
  return fcm;
}

function fcmError(...errorCodes: string[]): unknown {
  return {
    error: {
      code: 0,
      message: TOKEN,
      details: errorCodes.map((errorCode) => ({
        "@type": "type.googleapis.com/google.firebase.fcm.v1.FcmError",
        errorCode,
      })),
    },
  };
}

describe("the FCM transport (#480, ADR-0170)", () => {
  it("T-API-S512: opens nothing without an account; with one, a tick fetches one access token with an RS256 assertion and sends each phone the reminder", async () => {
    vi.stubEnv("FCM_SERVICE_ACCOUNT", undefined);
    expect(await openFcm()).toBeUndefined();
    expect(fetchMock).not.toHaveBeenCalled();
    stubFcmAccount();
    const timeout = vi.spyOn(AbortSignal, "timeout");

    const fcm = await open();
    expect(await fcm.send(TOKEN, PAYLOAD)).toBe("sent");
    expect(await fcm.send("b", PAYLOAD)).toBe("sent");
    expect(fetchMock.mock.calls.map(([url]) => url)).toEqual([
      TOKEN_URL,
      SEND_URL,
      SEND_URL,
    ]);
    expect(timeout.mock.calls).toEqual([[3000], [3000], [3000]]);
    fetchMock.mock.calls.forEach(([, init], call) => {
      expect(init.signal).toBe(timeout.mock.results[call]?.value);
    });

    const grant = new URLSearchParams(
      fetchMock.mock.calls[0]?.[1].body as URLSearchParams,
    );
    expect(grant.get("grant_type")).toBe(
      "urn:ietf:params:oauth:grant-type:jwt-bearer",
    );
    const { header, claims, signed, signature } = decodeJwt(
      grant.get("assertion") ?? "",
    );
    expect(header).toEqual({ alg: "RS256", typ: "JWT" });
    const { iat, exp, ...rest } = claims as Record<string, number>;
    expect(rest).toEqual({
      iss: SERVICE_ACCOUNT.client_email,
      scope: "https://www.googleapis.com/auth/firebase.messaging",
      aud: TOKEN_URL,
    });
    expect(Number(exp) - Number(iat)).toBe(3600);
    expect(Math.abs(Date.now() / 1000 - Number(iat))).toBeLessThan(30);
    expect(verify("sha256", signed, FCM_KEYS.publicKey, signature)).toBe(true);

    const sent = fetchMock.mock.calls[1]?.[1];
    expect(sent?.method).toBe("POST");
    expect(new Headers(sent?.headers).get("authorization")).toBe(
      "Bearer ya29.segredo",
    );
    expect(JSON.parse(sent?.body as string)).toEqual({
      message: {
        token: TOKEN,
        notification: PAYLOAD,
        android: {
          priority: "HIGH",
          ttl: "3600s",
          notification: { channel_id: "streak-reminder" },
        },
      },
    });
  });

  it("T-API-S513: only a 404 that says UNREGISTERED is gone; every other answer, an unreadable one and a timeout are failed and logged without the token", async () => {
    const errors = vi.spyOn(console, "error").mockImplementation(() => {});
    const fcm = await open();
    answer = () => Response.json(fcmError("UNREGISTERED"), { status: 404 });
    expect(await fcm.send(TOKEN, PAYLOAD)).toBe("gone");
    expect(errors).not.toHaveBeenCalled();

    const kept: [number, unknown][] = [
      [404, fcmError()],
      [404, { error: {} }],
      [404, "not an object"],
      [400, fcmError("INVALID_ARGUMENT")],
      [400, fcmError("UNREGISTERED")],
      [401, fcmError()],
      [403, fcmError("SENDER_ID_MISMATCH")],
      [429, fcmError("QUOTA_EXCEEDED")],
      [500, fcmError("INTERNAL")],
      [503, fcmError("UNAVAILABLE")],
    ];
    const answers = [
      ...kept.map(
        ([status, body]) =>
          () =>
            Response.json(body, { status }),
      ),
      () => new Response("<html>", { status: 404 }),
      () => {
        throw new DOMException("timed out", "TimeoutError");
      },
    ];
    for (const next of answers) {
      errors.mockClear();
      answer = next;
      expect(await fcm.send(TOKEN, PAYLOAD)).toBe("failed");
      expect(errors).toHaveBeenCalledTimes(1);
      const logged = inspect(errors.mock.calls, { depth: 9 });
      expect(logged).not.toContain(TOKEN);
      expect(logged).not.toContain("segredo");
    }
  });
});
