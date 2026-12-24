import { z } from "zod";

// JSON.parse quotes its input in the error it throws, and this input is a key.
const jsonText = z.string().transform((text, context): unknown => {
  try {
    return JSON.parse(text);
  } catch {
    context.addIssue("not valid JSON");
    return z.NEVER;
  }
});

export const fcmServiceAccountSchema = jsonText.pipe(
  z.object({
    project_id: z.string().min(1),
    client_email: z.string().min(1),
    private_key: z.string().min(1),
  }),
);
export type FcmServiceAccount = z.infer<typeof fcmServiceAccountSchema>;

export const fcmAccessTokenResponseSchema = z.object({
  access_token: z.string().min(1),
});

export const apnsErrorSchema = z.object({ reason: z.string() });

export const fcmErrorSchema = z.object({
  error: z.object({
    details: z
      .array(z.object({ errorCode: z.string().optional() }))
      .default([]),
  }),
});
