import { generateKeyPairSync } from "node:crypto";

import { vi } from "vitest";

export const APNS_KEYS = generateKeyPairSync("ec", {
  namedCurve: "P-256",
  publicKeyEncoding: { type: "spki", format: "pem" },
  privateKeyEncoding: { type: "pkcs8", format: "pem" },
});

export const FCM_KEYS = generateKeyPairSync("rsa", {
  modulusLength: 2048,
  publicKeyEncoding: { type: "spki", format: "pem" },
  privateKeyEncoding: { type: "pkcs8", format: "pem" },
});

export const SERVICE_ACCOUNT = {
  type: "service_account",
  project_id: "miolos-test",
  client_email: "push@miolos-test.iam.gserviceaccount.com",
  private_key: FCM_KEYS.privateKey,
};

export function decodeJwt(jwt: string) {
  const [head = "", claims = "", signature = ""] = jwt.split(".");
  const decoded = (part: string): unknown =>
    JSON.parse(Buffer.from(part, "base64url").toString());
  return {
    header: decoded(head),
    claims: decoded(claims),
    signed: Buffer.from(`${head}.${claims}`),
    signature: Buffer.from(signature, "base64url"),
  };
}

export function stubApnsKey(): void {
  vi.stubEnv("APNS_KEY_ID", "KEYID12345");
  vi.stubEnv("APNS_TEAM_ID", "TEAMID1234");
  vi.stubEnv("APNS_PRIVATE_KEY", APNS_KEYS.privateKey);
}

export function stubFcmAccount(): void {
  vi.stubEnv("FCM_SERVICE_ACCOUNT", JSON.stringify(SERVICE_ACCOUNT));
}

export function stubNativeKeys(): void {
  stubApnsKey();
  stubFcmAccount();
}
