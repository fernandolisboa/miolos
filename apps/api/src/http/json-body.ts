export type BodySchema<T> = {
  safeParse(raw: unknown): { success: true; data: T } | { success: false };
};

export const MAX_BODY_CHARS = 16 * 1024;

export async function parseJsonBody<T>(
  request: Request,
  schema: BodySchema<T>,
): Promise<{ success: true; data: T } | { success: false }> {
  const text = await request.text();
  if (text.length > MAX_BODY_CHARS) {
    return { success: false };
  }

  let raw: unknown;
  try {
    raw = JSON.parse(text);
  } catch {
    return { success: false };
  }
  return schema.safeParse(raw);
}
