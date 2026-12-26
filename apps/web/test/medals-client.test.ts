import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { fetchMedals } from "@miolos/play/medals/medals-client";
import { jsonResponse } from "./fetch-stub";

beforeEach(() => {
  vi.stubEnv("NEXT_PUBLIC_API_URL", "https://api.example.test");
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
});

describe("fetchMedals (T-WEB-S160)", () => {
  it("logs loudly and fetches nothing when NEXT_PUBLIC_API_URL is unset", async () => {
    vi.stubEnv("NEXT_PUBLIC_API_URL", undefined);
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);
    const errorSpy = vi.spyOn(console, "error").mockImplementation(() => {});

    expect(await fetchMedals()).toBeUndefined();

    expect(fetchMock).not.toHaveBeenCalled();
    expect(errorSpy).toHaveBeenCalledTimes(1);
  });

  it("parses a valid body against the contract — a shape-valid UNKNOWN id included, which PASSES (the skew posture)", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(() =>
        Promise.resolve(
          jsonResponse(200, {
            medals: ["first-win", "streak-7", "some-future-medal"],
          }),
        ),
      ),
    );

    expect(await fetchMedals()).toEqual({
      medals: ["first-win", "streak-7", "some-future-medal"],
    });
  });

  it("drops a field this build does not know (T-WEB-S1297)", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(() =>
        Promise.resolve(jsonResponse(200, { medals: ["first-win"], extra: 1 })),
      ),
    );
    expect(await fetchMedals()).toStrictEqual({ medals: ["first-win"] });
  });

  it("answers undefined on a malformed 200 body — never a throw into the UI", async () => {
    const malformed: readonly unknown[] = [
      {},
      { medals: ["Not-A-Slug"] },
      { medals: ["first-win", "first-win"] },
      { medals: "first-win" },
      "not an object",
    ];
    for (const body of malformed) {
      vi.stubGlobal(
        "fetch",
        vi.fn(() => Promise.resolve(jsonResponse(200, body))),
      );
      expect(await fetchMedals(), JSON.stringify(body)).toBeUndefined();
    }
  });

  it("answers undefined on a non-200 and on a network failure", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(() => Promise.resolve(jsonResponse(401, { error: "no-session" }))),
    );
    expect(await fetchMedals()).toBeUndefined();

    vi.stubGlobal(
      "fetch",
      vi.fn(() => Promise.reject(new TypeError("network down"))),
    );
    expect(await fetchMedals()).toBeUndefined();
  });
});
