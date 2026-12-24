import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

import { ESLint } from "eslint";
import tseslint from "typescript-eslint";
import { describe, expect, it, vi } from "vitest";

const repoRoot = join(dirname(fileURLToPath(import.meta.url)), "../../..");

const eslint = new ESLint({
  cwd: repoRoot,
  overrideConfigFile: join(repoRoot, "eslint.config.mjs"),
  overrideConfig: [
    {
      files: ["**/*.{ts,tsx}"],
      ...tseslint.configs.disableTypeChecked,
      languageOptions: {
        parserOptions: { projectService: false, project: false },
      },
    },
  ],
});

vi.setConfig({ testTimeout: 40_000 });

async function wallHits(source: string) {
  const [result] = await eslint.lintText(source, {
    filePath: join(repoRoot, "apps/mobile/src/ui/eslint-probe.tsx"),
  });
  return result!.messages
    .map((message) => message.ruleId)
    .filter((rule) => rule?.startsWith("no-restricted-"));
}

describe("T-LINT-S134: what apps/mobile may not import", () => {
  it.each([
    "@miolos/db",
    "@miolos/db/publishing",
    "@miolos/games/termo-answers",
    "../../../../packages/games/src/termo-answers",
    "../../node_modules/@miolos/games/src/termo-answers/index.ts",
    "posthog-react-native",
    "posthog-js",
    "@posthog/core",
    "rrweb",
  ])("bans %s", async (specifier) => {
    expect(
      await wallHits(`import * as x from "${specifier}"; export { x };`),
    ).toEqual(["no-restricted-imports"]);
  });

  it("bans the server-only daily content schemas", async () => {
    expect(
      await wallHits(
        'import { sudokuDailyContentSchema } from "@miolos/core"; export { sudokuDailyContentSchema };',
      ),
    ).toEqual(["no-restricted-imports"]);
  });

  it.each([
    'export const x = import("@miolos/games/termo-answers");',
    'export const x: unknown = require("@miolos/games/termo-answers");',
  ])("bans the dynamic form: %s", async (source) => {
    expect(await wallHits(source)).toEqual(["no-restricted-syntax"]);
  });

  it("lets the engines and the tokens in", async () => {
    expect(
      await wallHits(
        'import { goldenChecks } from "@miolos/games/golden"; import { light } from "@miolos/ui/tokens"; export { goldenChecks, light };',
      ),
    ).toEqual([]);
  });
});

describe("T-LINT-S135: apps/mobile holds no colour literal", () => {
  it.each(["#F7F2E9", "#fff", "rgba(0,0,0,.2)", "hsl(1 2% 3%)"])(
    "bans %s",
    async (color) => {
      expect(await wallHits(`export const x = "${color}";`)).toEqual([
        "no-restricted-syntax",
      ]);
    },
  );
});
