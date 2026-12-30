import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

import { describe, expect, it } from "vitest";

const script = fileURLToPath(
  new URL("../scripts/migrate-deployment.ts", import.meta.url),
);

function run(databaseUrl: string): { status: number | null; stderr: string } {
  return spawnSync(process.execPath, [script], {
    env: { ...process.env, DATABASE_URL_UNPOOLED: databaseUrl },
    encoding: "utf8",
  });
}

describe("the deploy's migration script", () => {
  it.each([
    ["unset", "", "DATABASE_URL_UNPOOLED is not set"],
    ["malformed", "postgres://u:s3cret@local host:x/d", "Invalid URL"],
    ["unreachable", "postgres://u:s3cret@localhost:1/d", "Could not connect"],
  ])(
    "T-DB-S454: %s URL: exits 1, says why and never prints the password",
    (_, databaseUrl, reason) => {
      const { status, stderr } = run(databaseUrl);

      expect(stderr).toContain(reason);
      expect(stderr).not.toContain("s3cret");
      expect(status).toBe(1);
    },
    // ADR-0055: CI gate 4359 ms × 4 → 20_000.
    20_000,
  );
});
