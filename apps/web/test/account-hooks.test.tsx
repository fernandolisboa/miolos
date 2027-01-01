import { useAccountVersion } from "@miolos/play/account/account-changes";
import { useAccountEmail } from "@miolos/play/account/use-account-email";
import { useSyncRow } from "@miolos/play/account/use-sync-row";
import { requestAttach } from "@miolos/play/attach/request-attach";
import { useAttachForm } from "@miolos/play/attach/use-attach-form";
import { act, renderHook, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";

import { jsonResponse } from "./fetch-stub";

vi.mock("@miolos/play/session/bootstrap", () => ({
  ensureSession: () => Promise.resolve(),
}));

const EMAIL = "jogadora@example.com";
const API_URL = "https://api.example.test";

const routes: Record<string, () => Response> = {};
const sent: [string, unknown][] = [];

beforeEach(() => {
  vi.stubEnv("NEXT_PUBLIC_API_URL", API_URL);
  sent.length = 0;
  Object.assign(routes, {
    "/account/state": () =>
      jsonResponse(200, { email: EMAIL, reminderConsent: false }),
    "/account/google": () => jsonResponse(200, { google: "unlinked" }),
  });
  vi.stubGlobal("fetch", (url: string, init?: RequestInit) => {
    const path = url.replace(API_URL, "");
    sent.push([path, init?.body && JSON.parse(init.body as string)]);
    return Promise.resolve(routes[path]!());
  });
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});

async function accountEmail() {
  const { result } = renderHook(() => ({
    ...useAccountEmail(),
    version: useAccountVersion(),
  }));
  await waitFor(() => {
    expect(result.current.account).toBeTruthy();
  });
  return result;
}

it("T-PLAY-S1700 the form asks once with a clean address, keeps what was typed on a refusal and says which one it was", async () => {
  const { result } = renderHook(() =>
    useAttachForm((body) => requestAttach("/attach/request-code", body)),
  );
  act(() => {
    result.current.setEmail("nada");
    result.current.setRecovery(true);
    result.current.setReminder(true);
  });
  await act(() => result.current.submit());
  expect(result.current.error).toBe("invalidEmail");
  expect(sent).toEqual([]);

  act(() => {
    result.current.setEmail(` ${EMAIL.toUpperCase()} `);
  });
  for (const [status, error] of [
    [429, "rateLimited"],
    [409, "alreadyAttached"],
    [502, "generic"],
    [200, "generic"],
  ] as const) {
    routes["/attach/request-code"] = () => jsonResponse(status, {});
    await act(() => result.current.submit());
    expect([result.current.phase, result.current.error]).toEqual([
      "form",
      error,
    ]);
  }

  routes["/attach/request-code"] = () => jsonResponse(200, { sent: true });
  await act(() => result.current.submit());
  expect([
    result.current.phase,
    result.current.sentTo,
    result.current.error,
  ]).toEqual(["sent", EMAIL, null]);
  expect(sent.at(-1)).toEqual([
    "/attach/request-code",
    { email: EMAIL, recoveryConsent: true, reminderConsent: true },
  ]);
});

it("T-PLAY-S1701 the reminder settles on the server's answer, and a failed change reads the account again", async () => {
  const result = await accountEmail();
  routes["/account/reminder-consent"] = () =>
    jsonResponse(200, { reminderConsent: true });
  await act(() => result.current.reminder.change(true));
  expect(result.current.account?.reminderConsent).toBe(true);

  routes["/account/reminder-consent"] = () => jsonResponse(500, {});
  await act(() => result.current.reminder.change(true));
  expect(result.current.account?.reminderConsent).toBe(false);
  expect(result.current.reminder).toMatchObject({ busy: false, failed: true });
});

it("T-PLAY-S1702 a removal empties the account and tells the page, and a failed one reads it again", async () => {
  const result = await accountEmail();
  const before = result.current.version;
  routes["/account/detach-email"] = () => jsonResponse(500, {});
  await act(async () => {
    expect(await result.current.detach()).toBe(false);
  });
  expect(result.current).toMatchObject({
    account: { email: EMAIL },
    detached: false,
    version: before + 1,
  });

  routes["/account/detach-email"] = () => jsonResponse(200, { detached: true });
  await act(async () => {
    expect(await result.current.detach()).toBe(true);
  });
  expect(result.current).toMatchObject({
    account: { email: null },
    detached: true,
    version: before + 2,
  });
});

it("T-PLAY-S1704 an e-mail the server says is gone empties the account and tells the page, asking nothing more", async () => {
  const result = await accountEmail();
  const before = result.current.version;
  sent.length = 0;
  act(() => {
    result.current.dropEmail();
  });
  expect(result.current).toMatchObject({
    account: { email: null },
    detached: true,
    version: before + 1,
  });
  expect(sent).toEqual([]);
});

it.each([
  [EMAIL, "unlinked", true],
  [null, "linked", true],
  [null, "unlinked", false],
])(
  "T-PLAY-S1703 an e-mail or a Google account is an account to sync with: %s, %s",
  async (email, google, expected) => {
    routes["/account/state"] = () =>
      jsonResponse(200, { email, reminderConsent: false });
    routes["/account/google"] = () => jsonResponse(200, { google });
    const { result } = renderHook(() => useSyncRow());
    expect(result.current.shown).toBe(false);
    await waitFor(() => {
      expect(sent).toHaveLength(2);
    });
    await act(async () => {});
    expect(result.current.shown).toBe(expected);
  },
);
