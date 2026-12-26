import {
  apiErrorResponseSchema,
  nativeSessionResponseSchema,
} from "@miolos/core";
import { parseJsonResponse } from "@miolos/play/api/client";
import type { HttpRequest, HttpResponse } from "@miolos/play/platform";
import * as SecureStore from "expo-secure-store";

import { onAppState } from "./app-state";
import { send } from "./network";
import { apiUrl } from "./request";

const PUBLIC_PATH =
  /^(?:app\/status|session\/native|hints|daily\/[a-z]+|archive(?:\/[a-z]+)?(?:\?date=[^/]*)?)$/;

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

export function onAccountReplaced(listener: () => void): void {
  replacedListeners.add(listener);
}

let token: string | undefined;
let minted = false;
let pending: Promise<string | undefined> | undefined;
let stopRetrying: (() => void) | undefined;

export async function sendWithSession(
  url: string,
  request?: HttpRequest,
): Promise<HttpResponse> {
  const api = `${apiUrl()}/`;
  if (!url.startsWith(api) || PUBLIC_PATH.test(url.slice(api.length))) {
    return await send(url, request);
  }
  const held = await currentToken();
  if (held === undefined) {
    return NO_ACCOUNT;
  }
  const response = await send(url, withBearer(held, request));
  if (response.status !== 401 || !(await saysNoSession(response))) {
    return response;
  }
  const replaced = replacement(held);
  if (replaced === undefined) {
    return response;
  }
  const next = await replaced;
  return next === undefined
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
  if (pending === undefined && token !== refused) {
    return Promise.resolve(token);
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
  // A read that throws rejects here and never mints: the account may be there.
  token = (await SecureStore.getItemAsync(storageKey())) ?? undefined;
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
    for (const listener of replacedListeners) {
      listener();
    }
  }
  await save(token);
  return token;
}

async function save(value: string): Promise<void> {
  try {
    await SecureStore.setItemAsync(storageKey(), value, {
      keychainAccessible: SecureStore.AFTER_FIRST_UNLOCK,
    });
    stopRetrying?.();
    stopRetrying = undefined;
  } catch {
    stopRetrying ??= onAppState(
      (state) => state === "active",
      () => void save(value),
    );
  }
}
