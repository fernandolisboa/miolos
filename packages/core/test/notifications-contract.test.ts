import { describe, expect, it } from "vitest";

import {
  apnsErrorSchema,
  fcmAccessTokenResponseSchema,
  fcmErrorSchema,
  fcmServiceAccountSchema,
  nativePushTokenSchema,
  notificationsDismissResponseSchema,
  notificationsDismissSchema,
  notificationsStateResponseSchema,
  pushNudgePayloadSchema,
  pushSubscribeResponseSchema,
  pushSubscribeSchema,
  pushUnsubscribeResponseSchema,
  pushUnsubscribeSchema,
  remoteConfigSchema,
} from "../src/index";

const ENDPOINT = "https://push.example.org/send/abc123";

describe("the notification responses drop unknown keys, the requests refuse them", () => {
  it("T-CORE-S100: unknown keys are refused in every request and absent from every parsed response, vapidPublicKey is nullable, the subscribe keys are non-empty and capped, and the endpoint must be an https URL of bounded length", () => {
    expect(
      notificationsStateResponseSchema.parse({
        eligible: true,
        vapidPublicKey: "BPublicKey",
      }),
    ).toEqual({ eligible: true, vapidPublicKey: "BPublicKey" });
    expect(
      notificationsStateResponseSchema.parse({
        eligible: false,
        vapidPublicKey: null,
      }),
    ).toEqual({ eligible: false, vapidPublicKey: null });
    expect(
      notificationsStateResponseSchema.parse({
        eligible: true,
        vapidPublicKey: null,
        threshold: 3,
      }),
    ).toStrictEqual({ eligible: true, vapidPublicKey: null });
    expect(
      notificationsStateResponseSchema.safeParse({ eligible: true }).success,
    ).toBe(false);

    expect(
      pushSubscribeSchema.parse({
        endpoint: ENDPOINT,
        keys: { p256dh: "k1", auth: "k2" },
      }),
    ).toEqual({ endpoint: ENDPOINT, keys: { p256dh: "k1", auth: "k2" } });
    expect(
      pushSubscribeSchema.safeParse({
        endpoint: "not a url",
        keys: { p256dh: "k1", auth: "k2" },
      }).success,
    ).toBe(false);
    expect(
      pushSubscribeSchema.safeParse({
        endpoint: ENDPOINT,
        keys: { p256dh: "", auth: "k2" },
      }).success,
    ).toBe(false);
    expect(
      pushSubscribeSchema.safeParse({
        endpoint: ENDPOINT,
        keys: { p256dh: "k1", auth: "" },
      }).success,
    ).toBe(false);

    for (const endpoint of [
      "http://169.254.169.254/latest/meta-data/",
      "http://localhost:5432/x",
      "file:///etc/passwd",
      "javascript:alert(1)",
      "data:text/plain,hi",
      "ftp://x.example/a",
    ]) {
      expect(
        pushSubscribeSchema.safeParse({
          endpoint,
          keys: { p256dh: "k1", auth: "k2" },
        }).success,
        endpoint,
      ).toBe(false);
      expect(pushUnsubscribeSchema.safeParse({ endpoint }).success).toBe(false);
    }
    expect(
      pushSubscribeSchema.safeParse({
        endpoint: `https://push.example.org/${"a".repeat(2100)}`,
        keys: { p256dh: "k1", auth: "k2" },
      }).success,
    ).toBe(false);
    expect(
      pushSubscribeSchema.safeParse({
        endpoint: ENDPOINT,
        keys: { p256dh: "k".repeat(129), auth: "k2" },
      }).success,
    ).toBe(false);
    expect(
      pushSubscribeSchema.safeParse({
        endpoint: ENDPOINT,
        keys: { p256dh: "k1", auth: "k".repeat(129) },
      }).success,
    ).toBe(false);

    expect(
      pushSubscribeSchema.safeParse({
        endpoint: ENDPOINT,
        keys: { p256dh: "k".repeat(88), auth: "k".repeat(22) },
      }).success,
    ).toBe(true);

    expect(
      pushSubscribeSchema.safeParse({
        endpoint: ENDPOINT,
        keys: { p256dh: "k1", auth: "k2", extra: "x" },
      }).success,
    ).toBe(false);
    expect(
      pushSubscribeSchema.safeParse({
        endpoint: ENDPOINT,
        keys: { p256dh: "k1", auth: "k2" },
        expirationTime: null,
      }).success,
    ).toBe(false);
    expect(
      pushSubscribeResponseSchema.parse({ subscribed: true, id: 1 }),
    ).toStrictEqual({ subscribed: true });
    expect(
      pushSubscribeResponseSchema.safeParse({ subscribed: false }).success,
    ).toBe(false);

    expect(pushUnsubscribeSchema.parse({ endpoint: ENDPOINT })).toEqual({
      endpoint: ENDPOINT,
    });
    expect(pushUnsubscribeSchema.safeParse({ endpoint: "nope" }).success).toBe(
      false,
    );
    expect(
      pushUnsubscribeSchema.safeParse({ endpoint: ENDPOINT, all: true })
        .success,
    ).toBe(false);
    expect(
      pushUnsubscribeResponseSchema.parse({ removed: true, count: 1 }),
    ).toStrictEqual({ removed: true });

    expect(notificationsDismissSchema.parse({})).toEqual({});
    expect(notificationsDismissSchema.safeParse({ anything: 1 }).success).toBe(
      false,
    );
    expect(notificationsDismissSchema.safeParse(null).success).toBe(false);
    expect(
      notificationsDismissResponseSchema.parse({ dismissed: true }),
    ).toEqual({ dismissed: true });
    expect(
      notificationsDismissResponseSchema.parse({ dismissed: true, at: 1 }),
    ).toStrictEqual({ dismissed: true });
  });
});

describe("remoteConfigSchema.pushOptInStreakThreshold (#145, ADR-0064/ADR-0025)", () => {
  it("T-CORE-S101: defaults to 3, clamps 1..365 integers, and parses from a rows override", () => {
    expect(remoteConfigSchema.parse({}).pushOptInStreakThreshold).toBe(3);

    expect(
      remoteConfigSchema.parse({ pushOptInStreakThreshold: 7 })
        .pushOptInStreakThreshold,
    ).toBe(7);
    expect(
      remoteConfigSchema.parse({ pushOptInStreakThreshold: 1 })
        .pushOptInStreakThreshold,
    ).toBe(1);
    expect(
      remoteConfigSchema.parse({ pushOptInStreakThreshold: 365 })
        .pushOptInStreakThreshold,
    ).toBe(365);

    for (const bad of [0, 366, 2.5, "3", null]) {
      expect(
        remoteConfigSchema.safeParse({ pushOptInStreakThreshold: bad }).success,
        String(bad),
      ).toBe(false);
    }
  });
});

describe("pushNudgePayloadSchema (#146, ADR-0064 decision 6)", () => {
  it("T-CORE-S108: strict — exactly title and body, both non-empty; an unknown key, an empty string and a missing field are all rejected", () => {
    const payload = {
      title: "Miolos",
      body: "Sua sequência de 3 dias termina à meia-noite, no horário de Brasília. Jogue hoje para mantê-la.",
    };
    expect(pushNudgePayloadSchema.parse(payload)).toEqual(payload);

    expect(
      pushNudgePayloadSchema.safeParse({ ...payload, url: "/binairo" }).success,
    ).toBe(false);

    expect(
      pushNudgePayloadSchema.safeParse({ ...payload, title: "" }).success,
    ).toBe(false);
    expect(
      pushNudgePayloadSchema.safeParse({ ...payload, body: "" }).success,
    ).toBe(false);
    expect(pushNudgePayloadSchema.safeParse({ title: "Miolos" }).success).toBe(
      false,
    );
  });
});

describe("nativePushTokenSchema (#480, ADR-0170)", () => {
  const accepts = (body: unknown) =>
    nativePushTokenSchema.safeParse(body).success;

  it("T-CORE-S321: an iOS token is lowercase hex pairs of any length and an Android token is URL-safe text; anything else, over 1024 characters or beside an unknown key is refused", () => {
    const ios = "0af9".repeat(16);
    const android = "dQw4w9:APA91b_x-Y";
    for (const accepted of [
      { platform: "ios", token: ios },
      { platform: "ios", token: "0a" },
      { platform: "ios", token: "ab".repeat(512) },
      { platform: "android", token: android },
      { platform: "android", token: "a".repeat(1024) },
    ]) {
      expect(nativePushTokenSchema.parse(accepted)).toEqual(accepted);
    }

    for (const token of [
      "",
      "0AF9",
      "0af",
      "0af9/../x",
      "0af9\n",
      android,
      "ab".repeat(513),
    ]) {
      expect(accepts({ platform: "ios", token }), token).toBe(false);
    }
    for (const token of ["", "a/b", "a b", "a\n", "á", "a".repeat(1025)]) {
      expect(accepts({ platform: "android", token }), token).toBe(false);
    }

    expect(accepts({ platform: "web", token: ios })).toBe(false);
    expect(accepts({ token: ios })).toBe(false);
    expect(accepts({ platform: "ios" })).toBe(false);
    expect(accepts({ platform: "ios", token: ios, sandbox: true })).toBe(false);
  });
});

describe("what Apple and Google send back (#480, ADR-0170)", () => {
  it("T-CORE-S322: the service account is read from its JSON text, a refusal never quotes it, and the answers tolerate fields we do not use", () => {
    const account = {
      project_id: "miolos",
      client_email: "push@miolos.iam.gserviceaccount.com",
      private_key: "-----BEGIN PRIVATE KEY-----\nsegredo\n",
    };
    expect(
      fcmServiceAccountSchema.parse(
        JSON.stringify({ type: "service_account", ...account }),
      ),
    ).toEqual(account);

    for (const text of [
      "segredo",
      '{"private_key": segredo}',
      JSON.stringify({ ...account, project_id: "" }),
      JSON.stringify({ private_key: "segredo" }),
    ]) {
      const refused = fcmServiceAccountSchema.safeParse(text);
      expect(refused.success, text).toBe(false);
      expect(String(refused.error)).not.toContain("segredo");
    }

    expect(
      fcmAccessTokenResponseSchema.parse({ access_token: "ya29", scope: "x" }),
    ).toEqual({ access_token: "ya29" });
    expect(
      fcmAccessTokenResponseSchema.safeParse({ access_token: "" }).success,
    ).toBe(false);

    expect(
      apnsErrorSchema.parse({ reason: "Unregistered", timestamp: 1 }),
    ).toEqual({ reason: "Unregistered" });
    expect(apnsErrorSchema.safeParse({}).success).toBe(false);

    expect(
      fcmErrorSchema.parse({
        error: { details: [{ errorCode: "UNREGISTERED" }, {}] },
      }).error.details,
    ).toEqual([{ errorCode: "UNREGISTERED" }, {}]);
    expect(fcmErrorSchema.parse({ error: {} }).error.details).toEqual([]);
    expect(fcmErrorSchema.safeParse("Not Found").success).toBe(false);
  });
});
