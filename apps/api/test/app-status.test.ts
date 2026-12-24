import {
  APP_HEADER,
  appStatusResponseSchema,
  formatAppHeader,
  type AppClient,
  type AppPlatform,
} from "@miolos/core";
import { sql } from "@miolos/db";
import { setRemoteConfigValue } from "@miolos/db/publishing";
import { createTestDb } from "@miolos/db/testing";
import { NextRequest } from "next/server";
import {
  afterAll,
  afterEach,
  beforeAll,
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from "vitest";

import * as route from "../app/app/status/route";

const MINIMUM_KEYS = {
  ios: "minimumIosVersion",
  android: "minimumAndroidVersion",
} as const satisfies Record<AppPlatform, string>;
const PLATFORMS = ["ios", "android"] as const;

let ctx: Awaited<ReturnType<typeof createTestDb>>;
let dbOverride: Awaited<ReturnType<typeof createTestDb>>["db"] | undefined;

vi.mock("../src/db", () => ({
  getDb: () => dbOverride ?? ctx.db,
}));

beforeAll(async () => {
  ctx = await createTestDb();
}, 30_000);

beforeEach(async () => {
  await ctx.db.execute(sql`truncate table remote_config`);
  vi.stubEnv("WEB_ORIGIN", "https://miolos.app");
  dbOverride = undefined;
});

afterEach(() => {
  vi.unstubAllEnvs();
});

afterAll(async () => {
  await ctx.close();
});

function get(header?: string): Promise<Response> {
  const headers = new Headers();
  if (header !== undefined) {
    headers.set(APP_HEADER, header);
  }
  return route.GET(
    new NextRequest("http://localhost:3001/app/status", { headers }),
  );
}

async function updateRequired(
  platform: AppPlatform,
  version: AppClient["version"],
): Promise<boolean> {
  const response = await get(formatAppHeader({ platform, version }));
  expect(response.status).toBe(200);
  expect(response.headers.get("cache-control")).toBe("no-store");
  expect(response.headers.get("set-cookie")).toBeNull();
  return appStatusResponseSchema.parse(await response.json()).updateRequired;
}

describe("GET /app/status (ADR-0168)", () => {
  it("T-API-S560: a version below its platform's minimum must update, one at or above it need not, and the other platform is untouched", async () => {
    expect(Object.keys(route).sort()).toEqual(["GET", "dynamic"]);
    expect(route.dynamic).toBe("force-dynamic");

    for (const platform of PLATFORMS) {
      await ctx.db.execute(sql`truncate table remote_config`);
      await setRemoteConfigValue(ctx.db, MINIMUM_KEYS[platform], "1.10.0");
      for (const [version, expected] of [
        ["1.9.0", true],
        ["1.9.99", true],
        ["1.10.0", false],
        ["1.10.1", false],
        ["2.0.0", false],
      ] as const) {
        expect(
          await updateRequired(platform, version),
          `${platform} ${version}`,
        ).toBe(expected);
      }
      const other = platform === "ios" ? "android" : "ios";
      expect(await updateRequired(other, "1.9.0"), other).toBe(false);
    }
  });

  it("T-API-S561: a missing or malformed header is an uncached 400 with a named error", async () => {
    for (const header of [
      undefined,
      "",
      "ios",
      "ios/1.4",
      "web/1.4.0",
      "ios/01.4.0",
      "ios/1.4.0, ios/1.4.0",
    ]) {
      const response = await get(header);
      expect(response.status, String(header)).toBe(400);
      expect(response.headers.get("cache-control")).toBe("no-store");
      expect(await response.json()).toEqual({ error: "invalid-app-header" });
    }
  });

  it("T-API-S562: with nothing stored no version is refused; raising the minimum blocks and lowering it unblocks, with no deploy", async () => {
    for (const platform of PLATFORMS) {
      const key = MINIMUM_KEYS[platform];
      expect(await updateRequired(platform, "0.0.0")).toBe(false);
      await setRemoteConfigValue(ctx.db, key, "1.5.0");
      expect(await updateRequired(platform, "1.4.0")).toBe(true);
      await setRemoteConfigValue(ctx.db, key, "1.4.0");
      expect(await updateRequired(platform, "1.4.0")).toBe(false);
    }
  });

  it("T-API-S562a: a database failure is an uncached 500, never an update order", async () => {
    dbOverride = new Proxy({} as NonNullable<typeof dbOverride>, {
      get() {
        throw new Error("connection lost");
      },
    });
    const response = await get("ios/1.4.0");
    expect(response.status).toBe(500);
    expect(response.headers.get("cache-control")).toBe("no-store");
    expect(await response.json()).toEqual({ error: "internal" });
  });
});
