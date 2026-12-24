import {
  fcmServiceAccountSchema,
  type FcmServiceAccount,
  type NativePushPlatform,
} from "@miolos/core";

export function isPushConfigured(): boolean {
  return (
    Boolean(process.env.VAPID_PUBLIC_KEY) &&
    Boolean(process.env.VAPID_PRIVATE_KEY) &&
    Boolean(process.env.VAPID_SUBJECT)
  );
}

type ApnsKey = { keyId: string; teamId: string; privateKey: string };

export function apnsKey(): ApnsKey | undefined {
  const keyId = process.env.APNS_KEY_ID;
  const teamId = process.env.APNS_TEAM_ID;
  const privateKey = process.env.APNS_PRIVATE_KEY;
  if (!keyId || !teamId || !privateKey) {
    return undefined;
  }
  return { keyId, teamId, privateKey };
}

export function fcmAccount(): FcmServiceAccount | undefined {
  const text = process.env.FCM_SERVICE_ACCOUNT;
  return text ? fcmServiceAccountSchema.parse(text) : undefined;
}

const NATIVE_CREDENTIALS = {
  ios: apnsKey,
  android: fcmAccount,
} satisfies Record<NativePushPlatform, () => unknown>;

export function isNativePushConfigured(platform: NativePushPlatform): boolean {
  return NATIVE_CREDENTIALS[platform]() !== undefined;
}
