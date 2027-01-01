import { z } from "zod";

import { opaqueTokenSchema } from "./session";

export const attachEmailSchema = z
  .string()
  .trim()
  .toLowerCase()
  .max(254)
  .pipe(z.email());

export const attachRequestSchema = z.strictObject({
  email: attachEmailSchema,
  recoveryConsent: z.literal(true),
  reminderConsent: z.boolean(),
});
export type AttachRequest = z.infer<typeof attachRequestSchema>;

export const attachRequestResponseSchema = z.object({
  sent: z.literal(true),
});
export type AttachRequestResponse = z.infer<typeof attachRequestResponseSchema>;

export const attachConfirmSchema = z.strictObject({
  token: opaqueTokenSchema,
});
export type AttachConfirmRequest = z.infer<typeof attachConfirmSchema>;

export const attachConfirmResponseSchema = z.object({
  merged: z.boolean(),
});
export type AttachConfirmResponse = z.infer<typeof attachConfirmResponseSchema>;

export const nativeAttachConfirmResponseSchema =
  attachConfirmResponseSchema.extend({ sessionToken: opaqueTokenSchema });

export const attachConfirmCodeSchema = z.strictObject({
  code: z.string().regex(/^\d{8}$/),
});

export const attachStateResponseSchema = z.object({
  eligible: z.boolean(),
});
export type AttachStateResponse = z.infer<typeof attachStateResponseSchema>;

export const attachDismissSchema = z.strictObject({});
export type AttachDismissRequest = z.infer<typeof attachDismissSchema>;

export const attachDismissResponseSchema = z.object({
  dismissed: z.literal(true),
});
export type AttachDismissResponse = z.infer<typeof attachDismissResponseSchema>;
