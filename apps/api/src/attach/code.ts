import { hashSessionToken } from "../session/token";

const CODES = 100_000_000;
const WHOLE_CODES = Math.floor(2 ** 32 / CODES) * CODES;

export function generateSignInCode(): string {
  let draw = WHOLE_CODES;
  while (draw >= WHOLE_CODES) {
    draw = crypto.getRandomValues(new Uint32Array(1))[0] ?? WHOLE_CODES;
  }
  return String(draw % CODES).padStart(8, "0");
}

export function hashSignInCode(userId: string, code: string): Promise<string> {
  return hashSessionToken(`${userId}:${code}`);
}
