import { readFile } from "node:fs/promises";

import { expect, it } from "vitest";

it.each(["api", "web"])(
  "T-API-S850: %s migrates its database before it builds, and skips Dependabot previews",
  async (app) => {
    const config: unknown = JSON.parse(
      await readFile(
        new URL(`../../${app}/vercel.json`, import.meta.url),
        "utf8",
      ),
    );
    expect(config).toMatchObject({
      buildCommand:
        "pnpm --filter @miolos/db db:migrate-deployment && turbo run build",
      git: { deploymentEnabled: { "dependabot/**": false } },
    });
  },
);
