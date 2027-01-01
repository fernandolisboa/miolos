import { attachRequestSchema, type AttachRequest } from "@miolos/core";
import { useState } from "react";

import type { AttachRequestResult } from "./request-attach";

type Phase = "form" | "sending" | "sent";
type AttachError =
  "generic" | "invalidEmail" | "rateLimited" | "alreadyAttached";

export function useAttachForm(
  request: (body: AttachRequest) => Promise<AttachRequestResult>,
) {
  const [phase, setPhase] = useState<Phase>("form");
  const [sentTo, setSentTo] = useState("");
  const [email, setEmail] = useState("");
  const [recovery, setRecovery] = useState(false);
  const [reminder, setReminder] = useState(false);
  const [error, setError] = useState<AttachError | null>(null);

  async function submit(): Promise<void> {
    const parsed = attachRequestSchema.safeParse({
      email,
      recoveryConsent: recovery,
      reminderConsent: reminder,
    });
    if (!parsed.success) {
      setError("invalidEmail");
      return;
    }
    setPhase("sending");
    setError(null);
    const result = await request(parsed.data);
    if (result === "sent") {
      setSentTo(parsed.data.email);
      setPhase("sent");
      return;
    }
    setPhase("form");
    setError(
      result === "rate-limited"
        ? "rateLimited"
        : result === "already-attached"
          ? "alreadyAttached"
          : "generic",
    );
  }

  return {
    phase,
    sentTo,
    email,
    setEmail,
    recovery,
    setRecovery,
    reminder,
    setReminder,
    error,
    submit,
  };
}
