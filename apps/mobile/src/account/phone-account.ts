import { z } from "zod";

import { readStored, removeStored, writeStored } from "../platform/stored-json";

const KEY = "miolos:account";

// "entering" and "leaving": a sign-in or a sign-out went out, and no clear answer came back.
const phoneAccountSchema = z.enum([
  "signed-in",
  "entering",
  "leaving",
  "ended",
  "settled",
]);
type PhoneAccount = z.infer<typeof phoneAccountSchema>;

export const readPhoneAccount = (): PhoneAccount | undefined =>
  readStored(KEY, phoneAccountSchema);

export const expectsEmail = (): boolean =>
  ["signed-in", "leaving"].includes(readPhoneAccount() ?? "");

export function noteEmail(attached: boolean): void {
  if (attached) {
    writeStored(KEY, "signed-in");
  } else if (expectsEmail()) {
    writeStored(KEY, "settled");
  } else if (readPhoneAccount() === "entering") {
    removeStored(KEY);
  }
}

export function noteStreak(streak: number): void {
  if (streak > 0 && readPhoneAccount() === undefined) {
    writeStored(KEY, "settled");
  }
}

// Returns what puts the mark back after a clear refusal.
export function noteEntering(): () => void {
  const before = readPhoneAccount();
  if (before === "ended" || expectsEmail()) {
    return () => {};
  }
  writeStored(KEY, "entering");
  return () => {
    if (before === "settled") {
      writeStored(KEY, before);
    } else {
      removeStored(KEY);
    }
  };
}

export function noteLeaving(): void {
  writeStored(KEY, "leaving");
}

export function noteSessionAlive(): void {
  if (readPhoneAccount() === "leaving") {
    writeStored(KEY, "signed-in");
  }
}

export function noteSessionLost(): void {
  if (expectsEmail() || readPhoneAccount() === "entering") {
    writeStored(KEY, "ended");
  }
}
