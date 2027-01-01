import type { Db } from "@miolos/db";
import {
  isIdentityClashError,
  isWinnerLivenessError,
  mergeAccounts,
} from "@miolos/db/user";

import {
  attachEmailToUser,
  findVerifiedHolder,
  getAttachAccountState,
  userOwnsSession,
  type Claim,
} from "./service";
import { errorResponse } from "../http/responses";
import { createSessionForUser, requireUserId } from "../session/service";
import { generateSessionToken, hashSessionToken } from "../session/token";
import { captureEvent, runAfterResponse } from "../telemetry/capture";

function isVerifiedEmailUniqueViolation(error: unknown): boolean {
  let current: unknown = error;
  while (current instanceof Error) {
    if (current.message.includes("users_verified_email_uq")) {
      return true;
    }
    current = current.cause;
  }
  return false;
}

async function resolveWinner(
  db: Db,
  requesterId: string,
  email: string,
): Promise<
  { winnerId: string; merged: boolean } | "gone" | "conflict" | "clash"
> {
  const holder = await findVerifiedHolder(db, email);
  if (holder === undefined || holder === requesterId) {
    return { winnerId: requesterId, merged: false };
  }
  try {
    const { winnerId } = await mergeAccounts(
      db,
      requesterId,
      holder,
      requesterId,
    );
    return { winnerId, merged: true };
  } catch (error) {
    if (isIdentityClashError(error)) {
      return "clash";
    }
    if (!isWinnerLivenessError(error)) {
      console.error(
        "attach confirm: mergeAccounts failed mid-operation",
        error,
      );
      throw error;
    }

    if (!(await userOwnsSession(db, requesterId))) {
      return "gone";
    }
    const freshHolder = await findVerifiedHolder(db, email);
    if (freshHolder === undefined || freshHolder === requesterId) {
      return { winnerId: requesterId, merged: false };
    }
    try {
      const { winnerId } = await mergeAccounts(
        db,
        requesterId,
        freshHolder,
        requesterId,
      );
      return { winnerId, merged: true };
    } catch (retryError) {
      if (isIdentityClashError(retryError)) {
        return "clash";
      }
      if (!isWinnerLivenessError(retryError)) {
        console.error(
          "attach confirm: mergeAccounts retry failed mid-operation",
          retryError,
        );
        throw retryError;
      }
      return "conflict";
    }
  }
}

function refuse(status: number, error: string): { failure: Response } {
  return { failure: errorResponse(status, error) };
}

export async function completeAttach(
  db: Db,
  claim: Claim,
  presented: string | undefined,
): Promise<
  | { failure: Response }
  | { failure?: undefined; merged: boolean; sessionToken: string }
> {
  if (!(await userOwnsSession(db, claim.userId))) {
    return refuse(410, "invalid-or-expired");
  }

  const requesterAccount = await getAttachAccountState(db, claim.userId);
  if (
    requesterAccount &&
    requesterAccount.email !== null &&
    requesterAccount.email !== claim.email
  ) {
    return refuse(409, "email-already-attached");
  }

  const resolved = await resolveWinner(db, claim.userId, claim.email);
  if (resolved === "gone") {
    return refuse(410, "invalid-or-expired");
  }
  if (resolved === "conflict") {
    return refuse(409, "confirm-conflict");
  }
  if (resolved === "clash") {
    return refuse(409, "sign-in-attached");
  }

  // see ADR-0183
  if (
    !resolved.merged &&
    requesterAccount?.email === null &&
    requesterAccount.identified &&
    (await requireUserId(db, presented)) !== claim.userId
  ) {
    return refuse(409, "other-browser");
  }

  try {
    const attached = await attachEmailToUser(db, {
      userId: resolved.winnerId,
      email: claim.email,
      reminderConsent: claim.reminderConsent,
      tokenCreatedAt: claim.createdAt,
    });
    if (!attached) {
      return refuse(409, "email-already-attached");
    }
  } catch (error) {
    if (isVerifiedEmailUniqueViolation(error)) {
      return refuse(409, "confirm-conflict");
    }
    throw error;
  }

  const sessionToken = generateSessionToken();
  await createSessionForUser(
    db,
    await hashSessionToken(sessionToken),
    resolved.winnerId,
  );

  const { winnerId, merged } = resolved;
  runAfterResponse(() =>
    captureEvent({
      db,
      distinctId: winnerId,
      event: "login_linked",
      properties: { merged },
    }),
  );

  return { merged, sessionToken };
}
