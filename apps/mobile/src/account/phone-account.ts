import { z } from "zod";

import { onAccountReplaced, sessionWasLost } from "../platform/session";
import { readStored, writeStored } from "../platform/stored-json";

const KEY = "miolos:account";

const phoneAccountSchema = z.enum(["signed-in", "ended", "settled"]);
type PhoneAccount = z.infer<typeof phoneAccountSchema>;

export const readPhoneAccount = (): PhoneAccount | undefined =>
  readStored(KEY, phoneAccountSchema);

export function startPhoneAccount(): void {
  onAccountReplaced(() => {
    if (sessionWasLost() && readPhoneAccount() === "signed-in") {
      writeStored(KEY, "ended");
    }
  });
}

export function noteEmail(attached: boolean): void {
  if (attached) {
    writeStored(KEY, "signed-in");
  } else if (readPhoneAccount() === "signed-in") {
    writeStored(KEY, "settled");
  }
}

export function noteStreak(streak: number): void {
  if (streak > 0 && readPhoneAccount() !== "signed-in") {
    writeStored(KEY, "settled");
  }
}
