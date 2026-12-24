import { z } from "zod";

export const APP_HEADER = "X-Miolos-App";

export const appPlatformSchema = z.enum(["ios", "android"]);
export type AppPlatform = z.infer<typeof appPlatformSchema>;

export const appVersionSchema = z
  .string()
  .regex(/^(0|[1-9]\d{0,3})(\.(0|[1-9]\d{0,3})){2}$/);

const appClientSchema = z.object({
  platform: appPlatformSchema,
  version: appVersionSchema,
});
export type AppClient = z.infer<typeof appClientSchema>;

export function formatAppHeader({ platform, version }: AppClient): string {
  return `${platform}/${version}`;
}

export function parseAppHeader(value: string | null): AppClient | undefined {
  const [platform, version, ...rest] = value?.split("/") ?? [];
  return rest.length === 0
    ? appClientSchema.safeParse({ platform, version }).data
    : undefined;
}

export function isOlderAppVersion(version: string, minimum: string): boolean {
  const parts = version.split(".").map(Number);
  const minimumParts = minimum.split(".").map(Number);
  for (const [index, part] of parts.entries()) {
    const other = minimumParts[index] ?? 0;
    if (part !== other) {
      return part < other;
    }
  }
  return false;
}

export const appStatusResponseSchema = z.object({
  updateRequired: z.boolean(),
});
export type AppStatusResponse = z.infer<typeof appStatusResponseSchema>;
