// @vitest-environment node
import { afterEach, beforeEach, expect, it, vi } from "vitest";

import { getDb } from "../src/db";

const createDb = vi.hoisted(() => vi.fn());
vi.mock("server-only", () => ({}));
vi.mock("@miolos/db", () => ({ createDb }));

const PRODUCTION_URL =
  "postgresql://miolos_web:p%40ss@ep-prod-pooler.neon.tech/miolos?sslmode=require";
const PREVIEW_HOST = "ep-preview-pooler.neon.tech";

beforeEach(() => {
  vi.stubEnv("WEB_DATABASE_URL", PRODUCTION_URL);
});

afterEach(() => {
  vi.unstubAllEnvs();
  createDb.mockReset();
});

it("T-WEB-S1841: a preview keeps the read-only role and takes its host from PGHOST", () => {
  vi.stubEnv("VERCEL_ENV", "preview");
  vi.stubEnv("PGHOST", PREVIEW_HOST);

  getDb();
  expect(createDb).toHaveBeenCalledExactlyOnceWith(
    PRODUCTION_URL.replace("ep-prod-pooler.neon.tech", PREVIEW_HOST),
  );
});

it.each([undefined, "", "ep-preview.neon.tech:5432", "a/b"])(
  "T-WEB-S1842: a preview with PGHOST %j throws instead of reading production",
  (host) => {
    vi.stubEnv("VERCEL_ENV", "preview");
    vi.stubEnv("PGHOST", host);

    expect(() => getDb()).toThrow("PGHOST");
    expect(createDb).not.toHaveBeenCalled();
  },
);

it.each(["production", undefined])(
  "T-WEB-S1843: VERCEL_ENV %j ignores PGHOST",
  (environment) => {
    vi.stubEnv("VERCEL_ENV", environment);
    vi.stubEnv("PGHOST", PREVIEW_HOST);

    getDb();
    expect(createDb).toHaveBeenCalledExactlyOnceWith(PRODUCTION_URL);
  },
);
