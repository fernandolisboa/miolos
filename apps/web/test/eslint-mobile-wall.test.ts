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

async function wallHits(source: string, file = "src/ui/eslint-probe.tsx") {
  const [result] = await eslint.lintText(source, {
    filePath: join(repoRoot, "apps/mobile", file),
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

  it("lets only Babel's and Metro's configs call require", async () => {
    const source = 'module.exports = require("expo/metro-config");';
    for (const file of ["babel.config.js", "metro.config.js"]) {
      expect.soft(await wallHits(source, file), file).toEqual([]);
    }
    for (const file of ["other.config.js", "src/metro.config.js"]) {
      expect
        .soft(await wallHits(source, file), file)
        .toEqual(["no-restricted-syntax"]);
    }
  });

  it.each(["lib/probe.ts", "src/probe.js", "src/probe.jsx"])(
    "covers %s, not only the source folder's TypeScript",
    async (file) => {
      expect(
        await wallHits('export * from "@miolos/games/termo-answers";', file),
      ).toEqual(["no-restricted-imports"]);
    },
  );

  it.each(["../x/../play/sync", "../play//sync", "../play/sync?x"])(
    "bans %s, a spelling the bans cannot read",
    async (specifier) => {
      expect(await wallHits(`export * from "${specifier}";`)).toContain(
        "no-restricted-syntax",
      );
    },
  );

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

  it.each([
    'export const x = { backgroundColor: "white" };',
    "export const x = (a: number) => `rgba(0, 0, 0, ${a})`;",
    'export const x = (d: boolean) => ({ color: d ? "white" : "transparent" });',
    'export const x = <Raised shadowColor="white" />;',
    'export const x = (d: boolean) => <Path fill={d ? "none" : "red"} />;',
  ])("bans %s", async (source) => {
    expect(await wallHits(source)).toEqual(["no-restricted-syntax"]);
  });

  it.each([
    'export const x = { backgroundColor: "transparent" };',
    'export const x = <Path fill="none" />;',
  ])("lets an absent colour in: %s", async (source) => {
    expect(await wallHits(source)).toEqual([]);
  });
});

it.each([
  "src/free-play/eslint-probe.tsx",
  "src/app/modo-livre/eslint-probe.tsx",
])(
  "T-LINT-S887: %s may not reach the account, in the app or in the shared code",
  async (file) => {
    for (const door of [
      "@miolos/play/account/delete-account",
      "../account/end-account",
      "../account",
    ]) {
      expect
        .soft(await wallHits(`export * from "${door}";`, file), door)
        .toContain("no-restricted-imports");
    }
  },
);

describe("T-LINT-S525: what the app's free play may not import", () => {
  const FREE_PLAY = [
    "src/free-play/eslint-probe.tsx",
    "src/app/modo-livre/eslint-probe.tsx",
  ];

  const reexport = (specifier: string) => `export * from "${specifier}";`;

  it.each([
    "@miolos/play/platform",
    "../platform/storage",
    "../../platform/native-platform",
    "expo-sqlite",
    "expo-sqlite/kv-store",
    "expo-file-system",
    "expo-file-system/legacy",
    "expo/fetch",
    "@miolos/play/play/sync",
    "@miolos/play/play/play-record",
    "@miolos/play/streak/use-streak",
    "@miolos/play/stats/use-stats",
    "@miolos/play/day/day-client",
    "@miolos/play/session/bootstrap",
    "@miolos/play/api/client",
    "@miolos/play/telemetry/client",
    "@miolos/play/binairo/use-binairo-play",
    "@miolos/play/sudoku/use-sudoku-play",
    "@miolos/db",
    "posthog-js",
    "../../../../packages/play/src/platform",
    "@miolos/play/termo/use-termo-play",
    "@miolos/play/termo/guess-client",
    "../termo/termo-screen",
    "../termo/use-termo-play",
    "../termo/board",
    "../termo/termo-board.module.css",
    "../termo",
  ])("bans %s", async (specifier) => {
    for (const file of FREE_PLAY) {
      expect
        .soft(await wallHits(reexport(specifier), file), file)
        .toContain("no-restricted-imports");
    }
  });

  it("keeps the app's other bans: dynamic imports and colour literals", async () => {
    for (const file of FREE_PLAY) {
      for (const source of [
        'export const x = import("@miolos/play/platform");',
        'export const x = "#fff";',
      ]) {
        expect
          .soft(await wallHits(source, file), `${file}: ${source}`)
          .toEqual(["no-restricted-syntax"]);
      }
    }
  });

  it.each([
    "@miolos/play/free-play/use-free-binairo-board",
    "@miolos/play/free-play/use-free-sudoku-board",
    "@miolos/play/sudoku/hint",
    "@miolos/play/settings/settings",
    "@miolos/games/binairo",
    "../play/play-frame",
    "../play/haptics",
    "../ui/button",
    "../termo/layout",
    "../termo/termo-board",
    "../termo/termo-frame",
    "../termo/termo-keyboard",
    "../termo/termo-view",
    "../../termo/termo-well",
    "../termo/use-termo-haptics",
    "@miolos/play/termo/key-rows",
    "@miolos/play/termo/row-view",
    "@miolos/play/termo/state",
    "@miolos/play/termo/types",
    "@miolos/play/termo/use-termo-board",
    "expo-router",
  ])("lets %s in", async (specifier) => {
    for (const file of FREE_PLAY) {
      expect.soft(await wallHits(reexport(specifier), file), file).toEqual([]);
    }
  });

  it("leaves the platform and storage open to the rest of the app", async () => {
    for (const specifier of [
      "@miolos/play/platform",
      "expo-sqlite/kv-store",
      "../platform/storage",
    ]) {
      expect.soft(await wallHits(reexport(specifier))).toEqual([]);
    }
  });
});

describe("T-LINT-S656: only the session module holds the token", () => {
  const imports = 'export { getItemAsync } from "expo-secure-store";';

  it.each([
    "src/platform/network.ts",
    "src/platform/native-platform.ts",
    "src/platform/session.tsx",
    "src/daily/session.ts",
    "src/app/index.tsx",
    "src/free-play/eslint-probe.tsx",
  ])("bans expo-secure-store in %s", async (file) => {
    expect(await wallHits(imports, file)).toEqual(["no-restricted-imports"]);
  });

  it("lets it into platform/session.ts, which keeps the other bans", async () => {
    const file = "src/platform/session.ts";
    expect(await wallHits(imports, file)).toEqual([]);
    expect(await wallHits('export * from "@miolos/db";', file)).toEqual([
      "no-restricted-imports",
    ]);
    expect(
      await wallHits('export const x = import("expo-secure-store");', file),
    ).toEqual(["no-restricted-syntax"]);
  });
});

describe("T-LINT-S657: free play cannot reach the session, the day or a daily", () => {
  it.each([
    "../platform/session",
    "../platform/network",
    "../platform/stored-json",
    "../day/known-day",
    "../daily/daily-puzzle",
    "../daily",
    "../sudoku/sudoku-daily",
    "../streak/streak",
    "@miolos/play/day/day-truth",
  ])("bans %s", async (specifier) => {
    const source = `export * from "${specifier}";`;
    for (const file of [
      "src/free-play/eslint-probe.tsx",
      "src/app/modo-livre/eslint-probe.tsx",
    ]) {
      expect
        .soft(await wallHits(source, file), file)
        .toEqual(["no-restricted-imports"]);
    }
    expect(await wallHits(source, "src/ui/eslint-probe.tsx")).toEqual([]);
  });
});

describe("T-LINT-S849: the app's free play never shares and never draws a day's result", () => {
  it.each([
    "@miolos/play/play/share-text",
    "@miolos/play/play/conclusion-day",
    "@miolos/play/play/stamp-face",
    "@miolos/play/nonogram/day-picture",
    "@miolos/play/stats/stats-bars",
    "@miolos/play/stats/result-stats",
  ])("bans %s, clean from the rest of the app", async (specifier) => {
    const source = `export * from "${specifier}";`;
    for (const file of [
      "src/free-play/eslint-probe.tsx",
      "src/app/modo-livre/eslint-probe.tsx",
    ]) {
      expect
        .soft(await wallHits(source, file), file)
        .toEqual(["no-restricted-imports"]);
    }
    expect(await wallHits(source, "src/ui/eslint-probe.tsx")).toEqual([]);
  });
});

describe("T-LINT-S850: the app's free play never reaches the conclusion", () => {
  it.each(["../conclusion", "../conclusion/conclusion"])(
    "bans %s",
    async (specifier) => {
      const source = `export * from "${specifier}";`;
      for (const file of [
        "src/free-play/eslint-probe.tsx",
        "src/app/modo-livre/eslint-probe.tsx",
      ]) {
        expect
          .soft(await wallHits(source, file), file)
          .toEqual(["no-restricted-imports"]);
      }
      expect(await wallHits(source, "src/daily/eslint-probe.tsx")).toEqual([]);
    },
  );
});

it.each([
  "src/ui/eslint-probe.tsx",
  "src/platform/session.ts",
  "src/free-play/eslint-probe.tsx",
  "src/app/modo-livre/eslint-probe.tsx",
])(
  "T-LINT-S888: %s draws text through src/ui/text.tsx, never straight from React Native",
  async (file) => {
    for (const source of [
      'export { Text } from "react-native";',
      'import { Text as T, View } from "react-native"; export { T, View };',
    ]) {
      expect
        .soft(await wallHits(source, file), source)
        .toEqual(["no-restricted-imports"]);
    }
    if (file.endsWith(".tsx")) {
      expect
        .soft(await wallHits("export const x = <Animated.Text />;", file))
        .toEqual(["no-restricted-syntax"]);
      expect
        .soft(
          await wallHits(
            'import { View, type TextProps } from "react-native"; import { Text } from "../ui/text"; export { Text, View }; export type { TextProps };',
            file,
          ),
        )
        .toEqual([]);
    }
  },
);
