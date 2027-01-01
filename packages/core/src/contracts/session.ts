import { z } from "zod";

export const opaqueTokenSchema = z.string().regex(/^[A-Za-z0-9_-]{43}$/);

export const sessionResponseSchema = z.object({
  userId: z.uuid(),
  created: z.boolean(),
});

export type SessionResponse = z.infer<typeof sessionResponseSchema>;

export const nativeSessionResponseSchema = sessionResponseSchema.extend({
  sessionToken: opaqueTokenSchema,
});

export const nativeSessionEndSchema = z.strictObject({
  confirm: z.literal(true),
});

export const nativeSessionEndResponseSchema = z.object({
  ended: z.literal(true),
});
