import {
  apiErrorResponseSchema,
  nativeAttachConfirmResponseSchema,
  nativeSessionResponseSchema,
} from "@miolos/core";
import { parseJsonResponse } from "@miolos/play/api/client";
import type { HttpRequest, HttpResponse } from "@miolos/play/platform";
import * as SecureStore from "expo-secure-store";
import { useSyncExternalStore } from "react";

import {
  noteEmail,
  noteEntering,
  noteSessionAlive,
  noteSessionLost,
} from "../account/phone-account";
import { onAppState } from "./app-state";
import { send } from "./network";
import { apiUrl } from "./request";

const PUBLIC_PATH =
  /^(?:app\/status|hints|daily\/[a-z]+|archive(?:\/[a-z]+)?(?:\?date=[^/]*)?)$/;

// Never the mint's own status: the completion sync drops a game on some 4xx.
const NO_ACCOUNT: HttpResponse = {
  ok: false,
  status: 503,
  json: () => Promise.resolve({}),
};

// One token per API, so a build aimed elsewhere never sends it or overwrites it.
function storageKey(): string {
  const [host = ""] = (apiUrl() ?? "").replace(/^[^:]*:\/\//, "").split("/");
  return `miolos.session.${host.replace(/[^\w.-]/g, "_")}`;
}

const replacedListeners = new Set<() => void>();

export function onAccountReplaced(listener: () => void): () => void {
  replacedListeners.add(listener);
  return () => {
    replacedListeners.delete(listener);
  };
}

let token: string | undefined;
let minted = false;
let pending: Promise<string | undefined> | undefined;
let stopRetrying: (() => void) | undefined;
let epoch = 0;
let ending = false;
let accounts = 0;
let erased: Promise<void> | undefined;
let lost = false;
let gate: Promise<void> | undefined;
let out = 0;
let onIdle: (() => void) | undefined;
let onSaved: (() => void) | undefined;
let takeOver: (() => boolean) | undefined;

// This run found its session dead and put a new account in its place.
export const sessionWasLost = (): boolean => lost;

// The work runs before a dead session is replaced; true says it ended the account itself.
export function onSessionDead(work: () => boolean): void {
  takeOver = work;
}

export const useAccountEpoch = (): number =>
  useSyncExternalStore(onAccountReplaced, () => epoch);

export const accountCount = (): number => accounts;

export const useAccountCount = (): number =>
  useSyncExternalStore(onAccountReplaced, accountCount);

// Meanwhile a refused token is not replaced: the deletion would go again on the new account.
export async function endingSession<T>(
  work: () => Promise<T>,
): Promise<T | undefined> {
  if (ending || gate !== undefined) {
    return undefined;
  }
  ending = true;
  try {
    return await work();
  } finally {
    ending = false;
  }
}

export async function forgetSession(): Promise<void> {
  epoch += 1;
  token = undefined;
  lost = false;
  stopSaving();
  erased = SecureStore.deleteItemAsync(storageKey()).catch(() => {});
  await erased;
  tellReplaced();
}

function tellReplaced(): void {
  accounts += 1;
  for (const listener of [...replacedListeners]) {
    listener();
  }
}

export type Exchange =
  { readonly merged: boolean } | { readonly refused: HttpResponse } | undefined;

// A finished game sent to the old account after the merge copied it would be
// lost, so requests wait outside from before the confirm until the new token.
export async function exchangeSession(
  code: string,
  saved: () => void,
): Promise<Exchange> {
  if (ending || gate !== undefined) {
    return undefined;
  }
  let release: () => void = () => {};
  gate = new Promise((resolve) => {
    release = resolve;
  });
  try {
    if (out > 0) {
      await new Promise<void>((resolve) => {
        onIdle = resolve;
      });
    }
    return await confirmCode(code, saved);
  } finally {
    gate = undefined;
    release();
  }
}

async function confirmCode(code: string, saved: () => void): Promise<Exchange> {
  const held = await currentToken().catch(() => undefined);
  if (held === undefined) {
    return undefined;
  }
  const refused = noteEntering();
  const response = await send(
    `${apiUrl()}/attach/confirm-code`,
    withBearer(held, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ code }),
    }),
  ).catch(() => undefined);
  const adopted = response?.ok
    ? await parseJsonResponse(response, nativeAttachConfirmResponseSchema)
    : undefined;
  if (adopted === undefined) {
    if (
      response === undefined ||
      response.ok ||
      response.status === 401 ||
      response.status >= 500
    ) {
      minted = false;
      return undefined;
    }
    refused();
    return { refused: response };
  }
  stopSaving();
  token = adopted.sessionToken;
  minted = false;
  lost = false;
  noteEmail(true);
  onSaved = saved;
  await save(token);
  epoch += 1;
  tellReplaced();
  return { merged: adopted.merged };
}

export async function sendWithSession(
  url: string,
  request?: HttpRequest,
): Promise<HttpResponse> {
  const api = `${apiUrl()}/`;
  if (!url.startsWith(api) || PUBLIC_PATH.test(url.slice(api.length))) {
    return await send(url, request);
  }
  while (gate !== undefined) {
    await gate;
  }
  const asked = epoch;
  const isOpen = () => epoch === asked;
  out += 1;
  try {
    const response = await sendAsAccount(url, request, isOpen);
    return isOpen() ? response : NO_ACCOUNT;
  } finally {
    out -= 1;
    if (out === 0) {
      onIdle?.();
      onIdle = undefined;
    }
  }
}

async function sendAsAccount(
  url: string,
  request: HttpRequest | undefined,
  isOpen: () => boolean,
): Promise<HttpResponse> {
  const held = await currentToken();
  if (held === undefined || !isOpen()) {
    return NO_ACCOUNT;
  }
  const response = await send(url, withBearer(held, request));
  if (response.ok && !ending) {
    noteSessionAlive();
  }
  if (response.status !== 401 || !(await saysNoSession(response))) {
    return response;
  }
  const replaced = replacement(held);
  if (replaced === undefined) {
    return response;
  }
  const next = await replaced;
  return next === undefined || !isOpen()
    ? NO_ACCOUNT
    : await send(url, withBearer(next, request));
}

const withBearer = (
  bearer: string,
  request: HttpRequest | undefined,
): Partial<HttpRequest> => ({
  ...request,
  headers: { ...request?.headers, Authorization: `Bearer ${bearer}` },
});

async function saysNoSession(response: HttpResponse): Promise<boolean> {
  const body = await parseJsonResponse(response, apiErrorResponseSchema);
  return body?.error === "no-session";
}

function currentToken(): Promise<string | undefined> {
  if (token === undefined || pending !== undefined) {
    return once(readOrMint);
  }
  if (stopRetrying !== undefined) {
    void save(token);
  }
  return Promise.resolve(token);
}

function replacement(refused: string): Promise<string | undefined> | undefined {
  if (ending) {
    return undefined;
  }
  if (pending === undefined && token !== refused) {
    return Promise.resolve(token);
  }
  if (pending === undefined && takeOver?.()) {
    return Promise.resolve(undefined);
  }
  return pending === undefined && minted ? undefined : once(mint);
}

function once(
  work: () => Promise<string | undefined>,
): Promise<string | undefined> {
  pending ??= work().finally(() => {
    pending = undefined;
  });
  return pending;
}

async function readOrMint(): Promise<string | undefined> {
  if (erased === undefined) {
    // A read that throws rejects here and never mints: the account may be there.
    token = (await SecureStore.getItemAsync(storageKey())) ?? undefined;
  } else {
    await erased;
  }
  return token ?? (await mint());
}

async function mint(): Promise<string | undefined> {
  const response = await send(`${apiUrl()}/session/native`, { method: "POST" });
  const session = response.ok
    ? await parseJsonResponse(response, nativeSessionResponseSchema)
    : undefined;
  if (session === undefined) {
    return undefined;
  }
  const dead = token;
  token = session.sessionToken;
  minted = true;
  if (dead !== undefined) {
    lost = true;
    noteSessionLost();
    tellReplaced();
  }
  await save(token);
  return token;
}

async function save(value: string): Promise<void> {
  const saved = await SecureStore.setItemAsync(storageKey(), value, {
    keychainAccessible: SecureStore.AFTER_FIRST_UNLOCK,
  }).then(
    () => true,
    () => false,
  );
  if (value !== token) {
    return;
  }
  if (saved) {
    onSaved?.();
    stopSaving();
  } else {
    stopRetrying ??= onAppState(
      (state) => state === "active",
      () => void save(value),
    );
  }
}

function stopSaving(): void {
  stopRetrying?.();
  stopRetrying = undefined;
  onSaved = undefined;
}
