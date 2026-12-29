import { sessionResponseSchema } from "@miolos/core";

import { platform } from "../platform";
import { markSessionReady } from "../telemetry/client";

import { apiBaseUrl } from "../api/client";

let pending: Promise<void> | undefined;

let reminting: Promise<boolean> | undefined;
let remintSpent = false;

let mintFailed = false;

export function ensureSession(): Promise<void> {
  pending ??= mintSession()
    .then((minted) => {
      mintFailed = !minted;
    })
    .finally(() => {
      try {
        markSessionReady();
      } catch {
        // A telemetry drain must never reach the session contract.
      }
    });
  return pending;
}

export function remintSession(): Promise<boolean> {
  if (reminting !== undefined) {
    return reminting;
  }
  if (remintSpent) {
    return Promise.resolve(false);
  }
  remintSpent = true;
  return startMint();
}

export function retryFailedMint(): Promise<void> {
  if (mintFailed && reminting === undefined) {
    void startMint();
  }
  return ensureSession();
}

// The one slot for any mint after the first: two in flight make two accounts.
function startMint(): Promise<boolean> {
  const attempt = mintSession()
    .catch(() => false)
    .then((minted) => {
      reminting = undefined;
      mintFailed = !minted;
      if (!minted) {
        remintSpent = false;
      }
      return minted;
    });
  reminting = attempt;

  pending = attempt.then(() => undefined);
  return attempt;
}

export function confirmSession(): void {
  remintSpent = false;
}

async function mintSession(): Promise<boolean> {
  const apiUrl = apiBaseUrl(
    "session bootstrap skipped, no identity will be minted",
  );
  if (!apiUrl) {
    return false;
  }
  try {
    const response = await platform().http.send(`${apiUrl}/session`, {
      method: "POST",
    });
    if (!response.ok) {
      return false;
    }

    try {
      sessionResponseSchema.parse(await response.json());
    } catch {
      console.error(
        "POST /session answered 200 with a body the session contract refuses; the cookie is honoured, the contract has drifted",
      );
    }
    return true;
  } catch {
    return false;
  }
}
