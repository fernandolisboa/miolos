import { afterEach, describe, expect, it } from "vitest";

import { installPlatform, platform } from "../src/platform";
import { postGuesses } from "../src/termo/guess-client";

const inert = platform();

afterEach(() => {
  installPlatform(inert);
});

function failingServer(online: boolean): void {
  installPlatform({
    ...inert,
    http: {
      baseUrl: () => "https://api.example.test",
      send: (url) =>
        Promise.resolve(
          url.endsWith("/session")
            ? {
                ok: true,
                status: 200,
                json: () =>
                  Promise.resolve({
                    userId: "3f8a1c1e-6a53-4f0e-9d0b-0d6f3c1b2a47",
                    created: true,
                  }),
              }
            : { ok: false, status: 503, json: () => Promise.resolve({}) },
        ),
    },
    lifecycle: { ...inert.lifecycle, isOnline: () => online },
  });
}

describe("a Termo turn the server failed to judge, on a platform with no DOM", () => {
  it("T-PLAY-S752: is held, as offline when the platform has no connection and as the server's failure when it has", async () => {
    failingServer(false);
    expect(await postGuesses("2026-12-24", ["abaco"])).toEqual({
      kind: "held",
      reason: "offline",
    });

    failingServer(true);
    expect(await postGuesses("2026-12-24", ["abaco"])).toEqual({
      kind: "held",
      reason: "server",
    });
  });
});
