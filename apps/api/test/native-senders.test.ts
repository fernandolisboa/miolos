import { inspect } from "node:util";

import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { openNativeSenders } from "../src/notify/native";
import {
  APNS_KEYS,
  SERVICE_ACCOUNT,
  stubNativeKeys,
} from "./native-push-helpers";

let google: () => Response;

beforeEach(() => {
  stubNativeKeys();
  google = () => Response.json({ access_token: "ya29" });
  vi.stubGlobal("fetch", () => Promise.resolve().then(() => google()));
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
});

async function opened() {
  const { sendNative, broken, close } = await openNativeSenders();
  close();
  return { on: Object.keys(sendNative), broken };
}

const PEM_BODY = APNS_KEYS.privateKey.split("\n")[1] ?? "";

describe("openNativeSenders (#480, ADR-0170)", () => {
  it("T-API-S514: both keys open, the .p8 with real newlines and the account with its JSON-escaped ones; a missing key is off and not broken", async () => {
    const errors = vi.spyOn(console, "error").mockImplementation(() => {});
    expect(await opened()).toEqual({ on: ["ios", "android"], broken: [] });

    vi.stubEnv("APNS_PRIVATE_KEY", undefined);
    expect(await opened()).toEqual({ on: ["android"], broken: [] });
    vi.stubEnv("FCM_SERVICE_ACCOUNT", undefined);
    expect(await opened()).toEqual({ on: [], broken: [] });
    expect(errors).not.toHaveBeenCalled();
  });

  it.each([
    ["literal \\n", APNS_KEYS.privateKey.replaceAll("\n", "\\n")],
    ["a cut key", APNS_KEYS.privateKey.slice(0, 90)],
    ["not a key", "segredo"],
  ])(
    "T-API-S514: an APNs key that does not open (%s) turns off iOS only, and the log does not quote it",
    async (_name, privateKey) => {
      const errors = vi.spyOn(console, "error").mockImplementation(() => {});
      vi.stubEnv("APNS_PRIVATE_KEY", privateKey);
      expect(await opened()).toEqual({ on: ["android"], broken: ["ios"] });
      expect(errors).toHaveBeenCalledTimes(1);
      const logged = inspect(errors.mock.calls, { depth: 9 });
      expect(logged).toContain("ios");
      expect(logged).not.toContain("segredo");
      expect(logged).not.toContain(PEM_BODY);
    },
  );

  it.each<[string, string | undefined, (() => Response)?]>([
    ["text that is not JSON", '{"private_key": segredo'],
    ["no client_email", '{"private_key": "segredo"}'],
    [
      "a private key that does not import",
      JSON.stringify({ ...SERVICE_ACCOUNT, private_key: "segredo" }),
    ],
    [
      "Google refusing",
      undefined,
      () => Response.json({ error: "segredo" }, { status: 400 }),
    ],
    [
      "an answer with no access token",
      undefined,
      () => Response.json({ id_token: "segredo" }),
    ],
    [
      "Google hanging",
      undefined,
      () => {
        throw new DOMException("timed out", "TimeoutError");
      },
    ],
  ])(
    "T-API-S514: an FCM account that does not open (%s) turns off Android only, and the log does not quote it",
    async (_name, account, respond) => {
      const errors = vi.spyOn(console, "error").mockImplementation(() => {});
      if (account !== undefined) {
        vi.stubEnv("FCM_SERVICE_ACCOUNT", account);
      }
      google = respond ?? google;
      expect(await opened()).toEqual({ on: ["ios"], broken: ["android"] });
      expect(errors).toHaveBeenCalledTimes(1);
      const logged = inspect(errors.mock.calls, { depth: 9 });
      expect(logged).toContain("android");
      expect(logged).not.toContain("segredo");
    },
  );
});
