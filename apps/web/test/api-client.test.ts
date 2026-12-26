import { streakResponseSchema } from "@miolos/core";
import { apiGet, apiPost, apiPostRaw } from "@miolos/play/api/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { PLAY_SRC, webCodeOf, webSources } from "./ts-source";
import { jsonResponse } from "./fetch-stub";

const API_URL = "https://api.example.test";

const VALID_STREAK = { date: "2026-08-14", streak: 3, todayCounts: true };

function modulesContaining(needle: string): string[] {
  return webSources()
    .filter((module) => webCodeOf(module).includes(needle))
    .sort();
}

beforeEach(() => {
  vi.stubEnv("NEXT_PUBLIC_API_URL", API_URL);
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
});

const ABSENCE_SITES: readonly (readonly [string, string])[] = [
  [
    `${PLAY_SRC}/day/day-client.ts`,
    "day fetch skipped, the hub keeps this device's own day state",
  ],
  [
    `${PLAY_SRC}/streak/streak-client.ts`,
    "streak fetch skipped, the hub keeps the zero state",
  ],
  [
    `${PLAY_SRC}/medals/medals-client.ts`,
    "medals fetch skipped, the screen keeps the zero state",
  ],
  [
    `${PLAY_SRC}/stats/stats-client.ts`,
    "stats fetch skipped, the screen keeps the zero state",
  ],
  [
    `${PLAY_SRC}/stats/stats-client.ts`,
    "stats calendar fetch skipped, the screen keeps the zero state",
  ],
  [
    "src/push/push-client.ts",
    "notification calls skipped, the card stays absent",
  ],
  [
    `${PLAY_SRC}/onboarding/onboarding-client.ts`,
    "onboarding calls skipped, the card stays absent",
  ],
  [
    "src/attach/attach-client.ts",
    "attach calls skipped, the prompt stays absent",
  ],
  [
    `${PLAY_SRC}/termo/guess-client.ts`,
    "the termo guess cannot be judged, the turn is held",
  ],
  [
    `${PLAY_SRC}/play/sync.ts`,
    "the completion sync cannot run, results stay queued on this device",
  ],
  [
    `${PLAY_SRC}/session/bootstrap.ts`,
    "session bootstrap skipped, no identity will be minted",
  ],
  [
    `${PLAY_SRC}/telemetry/client.ts`,
    "puzzle_started not reported, telemetry stays blind",
  ],
  [
    `${PLAY_SRC}/api/use-fetched-free-hints.ts`,
    "hint allowance fetch skipped, every puzzle offers the default free hints",
  ],
];

describe("the one API client every credentialed request goes through (T-WEB-S363)", () => {
  it("all thirteen absence clauses survive the move, each still in the module it describes", () => {
    for (const [module, absence] of ABSENCE_SITES) {
      expect(webCodeOf(module), `${module} — ${absence}`).toContain(absence);
    }

    for (const [module, absence] of ABSENCE_SITES) {
      expect(
        webSources().filter((file) => webCodeOf(file).includes(absence)),
        `${absence} belongs to ${module} alone`,
      ).toEqual([module]);
    }
  });

  it("only the web platform reads the environment variable, and only the client and the telemetry relay read it through the port", () => {
    expect(modulesContaining("process.env.NEXT_PUBLIC_API_URL")).toEqual([
      "src/platform/web-platform.ts",
    ]);
    expect(modulesContaining("http.baseUrl()")).toEqual([
      `${PLAY_SRC}/api/client.ts`,
      `${PLAY_SRC}/telemetry/client.ts`,
    ]);
  });

  it("three modules build a credentialed request: the client, the mint and the telemetry relay", () => {
    expect(modulesContaining('credentials: "include"')).toEqual([
      "src/platform/web-platform.ts",
    ]);
    expect(modulesContaining("http.send(")).toEqual([
      `${PLAY_SRC}/api/client.ts`,
      `${PLAY_SRC}/session/bootstrap.ts`,
      `${PLAY_SRC}/telemetry/client.ts`,
    ]);
  });

  it("apiGet sends a bare credentialed GET and nothing else", async () => {
    const fetchMock = vi.fn(() =>
      Promise.resolve(jsonResponse(200, VALID_STREAK)),
    );
    vi.stubGlobal("fetch", fetchMock);

    await apiGet("/streak", streakResponseSchema, "unused");

    const [url, init] = fetchMock.mock.calls[0] as unknown as [
      string,
      RequestInit,
    ];
    expect(url).toBe(`${API_URL}/streak`);
    expect(init).toEqual({ credentials: "include" });
  });

  it("apiPostRaw sends exactly four options, and apiPost reads only the status off it", async () => {
    const fetchMock = vi.fn(() => Promise.resolve(jsonResponse(200, {})));
    vi.stubGlobal("fetch", fetchMock);

    await apiPostRaw("/attach/dismiss", { a: 1 }, "unused");

    const [url, init] = fetchMock.mock.calls[0] as unknown as [
      string,
      RequestInit,
    ];
    expect(url).toBe(`${API_URL}/attach/dismiss`);
    expect(init).toEqual({
      method: "POST",
      credentials: "include",
      headers: { "Content-Type": "application/json" },
      body: '{"a":1}',
    });

    vi.stubGlobal(
      "fetch",
      vi.fn(() => Promise.resolve(new Response(null, { status: 204 }))),
    );
    expect(await apiPost("/attach/dismiss", {}, "unused")).toBe(true);

    vi.stubGlobal(
      "fetch",
      vi.fn(() => Promise.resolve(jsonResponse(500, {}))),
    );
    expect(await apiPost("/attach/dismiss", {}, "unused")).toBe(false);
  });

  it("a non-ok status, an unparseable body, a rejecting fetch and an unserialisable body are all the same answer", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(() => Promise.resolve(jsonResponse(500, VALID_STREAK))),
    );
    expect(
      await apiGet("/streak", streakResponseSchema, "x"),
      "a 500 whose body would have parsed is still no answer",
    ).toBeUndefined();
    expect(await apiPost("/x", {}, "x")).toBe(false);

    vi.stubGlobal(
      "fetch",
      vi.fn(() => Promise.resolve(jsonResponse(200, { streak: "three" }))),
    );
    expect(await apiGet("/streak", streakResponseSchema, "x")).toBeUndefined();

    vi.stubGlobal(
      "fetch",
      vi.fn(() => Promise.reject(new TypeError("offline"))),
    );
    expect(await apiGet("/streak", streakResponseSchema, "x")).toBeUndefined();
    expect(await apiPostRaw("/x", {}, "x")).toBeUndefined();
    expect(await apiPost("/x", {}, "x")).toBe(false);

    const circular: Record<string, unknown> = {};
    circular.self = circular;
    vi.stubGlobal(
      "fetch",
      vi.fn(() => Promise.resolve(jsonResponse(200, {}))),
    );
    expect(
      await apiPostRaw("/x", circular, "x"),
      "a body JSON refuses answers, it does not throw",
    ).toBeUndefined();
  });

  it("a missing URL logs the caller's own clause and reaches the network on no path", async () => {
    vi.stubEnv("NEXT_PUBLIC_API_URL", undefined);
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);
    const errorSpy = vi.spyOn(console, "error").mockImplementation(() => {});

    expect(await apiGet("/streak", streakResponseSchema, "a tail")).toBe(
      undefined,
    );
    expect(await apiPostRaw("/x", {}, "another tail")).toBe(undefined);
    expect(await apiPost("/x", {}, "a third tail")).toBe(false);

    expect(fetchMock).not.toHaveBeenCalled();
    expect(errorSpy.mock.calls.map((call) => String(call[0]))).toEqual([
      "the API URL is unset: a tail",
      "the API URL is unset: another tail",
      "the API URL is unset: a third tail",
    ]);
  });

  it("the client reaches no session module — the mint ordering stays where ADR-0072 put it", () => {
    const client = webCodeOf(`${PLAY_SRC}/api/client.ts`);
    expect(client).not.toContain("session/bootstrap");
    expect(client).not.toContain("ensureSession");
    expect(
      client,
      "not a component, so no client boundary marker",
    ).not.toContain('"use client"');
  });
});
