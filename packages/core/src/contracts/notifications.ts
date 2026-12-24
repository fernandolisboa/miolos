import { z } from "zod";

export const notificationsStateResponseSchema = z.object({
  eligible: z.boolean(),
  vapidPublicKey: z.string().nullable(),
});
export type NotificationsStateResponse = z.infer<
  typeof notificationsStateResponseSchema
>;

export const pushSubscribeSchema = z.strictObject({
  endpoint: z.url({ protocol: /^https$/ }).max(2048),
  keys: z.strictObject({
    p256dh: z.string().min(1).max(128),
    auth: z.string().min(1).max(128),
  }),
});
export type PushSubscribeRequest = z.infer<typeof pushSubscribeSchema>;

export const pushSubscribeResponseSchema = z.object({
  subscribed: z.literal(true),
});
export type PushSubscribeResponse = z.infer<typeof pushSubscribeResponseSchema>;

export const pushUnsubscribeSchema = z.strictObject({
  endpoint: z.url({ protocol: /^https$/ }).max(2048),
});
export type PushUnsubscribeRequest = z.infer<typeof pushUnsubscribeSchema>;

export const pushUnsubscribeResponseSchema = z.object({
  removed: z.literal(true),
});
export type PushUnsubscribeResponse = z.infer<
  typeof pushUnsubscribeResponseSchema
>;

export const pushNudgePayloadSchema = z.strictObject({
  title: z.string().min(1),
  body: z.string().min(1),
});
export type PushNudgePayload = z.infer<typeof pushNudgePayloadSchema>;

export const streakReminderSchema = z.strictObject({
  to: z.email(),
  streak: z.number().int().min(1),
});
export type StreakReminder = z.infer<typeof streakReminderSchema>;

export const notificationsDismissSchema = z.strictObject({});
export type NotificationsDismissRequest = z.infer<
  typeof notificationsDismissSchema
>;

export const notificationsDismissResponseSchema = z.object({
  dismissed: z.literal(true),
});
export type NotificationsDismissResponse = z.infer<
  typeof notificationsDismissResponseSchema
>;

export const NATIVE_PUSH_PLATFORMS = ["ios", "android"] as const;
export type NativePushPlatform = (typeof NATIVE_PUSH_PLATFORMS)[number];

const nativeToken = z.string().max(1024);

export const nativePushTokenSchema = z.discriminatedUnion("platform", [
  z.strictObject({
    platform: z.literal("ios"),
    // The token becomes a URL path segment, so this check is the injection guard.
    token: nativeToken.regex(/^(?:[0-9a-f]{2})+$/),
  }),
  z.strictObject({
    platform: z.literal("android"),
    token: nativeToken.regex(/^[A-Za-z0-9_:-]+$/),
  }),
]);
export type NativePushToken = z.infer<typeof nativePushTokenSchema>;

export const REMINDER_CHANNEL_ID = "streak-reminder";
