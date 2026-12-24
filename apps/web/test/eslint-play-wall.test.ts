import { existsSync } from "node:fs";
import { join } from "node:path";

import { describe, expect, it, vi } from "vitest";

import { lintProbe, ruleIds, wallHits } from "./lint-probe";
import { REPO_ROOT } from "./module-graph";

vi.setConfig({ testTimeout: 40_000 });

const PLAY_PATH = "packages/play/src/play/eslint-probe.ts";
const PLAY_FREE_PATH = "packages/play/src/free-play/eslint-probe.ts";
const WEB_PATH = "apps/web/src/eslint-probe.ts";
const WEB_TEST_PATH = "apps/web/test/eslint-probe.test.ts";

function staticForms(specifier: string): readonly string[] {
  return [
    `import * as probe from "${specifier}";\nexport const used = probe;\n`,
    `import type { Probe } from "${specifier}";\nexport type Used = Probe;\n`,
    `export * from "${specifier}";\n`,
  ];
}

describe("packages/play imports only what a browser and a phone share (#476, ADR-0167)", () => {
  it("T-LINT-S114: the package wall is an allowlist: every other package, and every path out of src, reds", async () => {
    const outsiders = [
      "node:fs",
      "fs",
      "next/navigation",
      "react-dom",
      "react/jsx-runtime",
      "react-native",
      "expo-sqlite",
      "posthog-js",
      "@miolos/db",
      "@miolos/ui",
      "@miolos/web",
      "@miolos/play/play/sync",
      "@miolos/games/termo-answers",
      "@miolos/games/crossword",
      "@miolos/games/nonogram-colors",
      "@miolos/games/sudoku-variants",
      "@miolos/games/termo-free",
      "@miolos/games/colored-nonogram",
      "../../../db/src/schema",
      "../../../core/src/contracts/daily-content",
      "../node_modules/@miolos/db",
    ];
    for (const path of [PLAY_PATH, PLAY_FREE_PATH]) {
      for (const outsider of outsiders) {
        for (const source of staticForms(outsider)) {
          expect
            .soft(ruleIds(await lintProbe(path, source)), `${path}: ${source}`)
            .toContain("no-restricted-imports");
        }
      }
      for (const allowed of [
        "react",
        "zod",
        "@miolos/core",
        "@miolos/games",
        "@miolos/games/binairo",
        "@miolos/games/sudoku",
        "@miolos/games/nonogram",
        "@miolos/games/minesweeper",
        "@miolos/games/queens",
        "@miolos/games/termo",
        "../platform",
        "./catalog",
      ]) {
        const source = `import { probe } from "${allowed}";\nexport const used = probe;\n`;
        expect
          .soft(wallHits(await lintProbe(path, source)), `${path}: ${source}`)
          .toEqual([]);
      }
    }
  });

  it("T-LINT-S115: the server-only daily-content names are banned off @miolos/core here too", async () => {
    for (const path of [PLAY_PATH, PLAY_FREE_PATH]) {
      expect
        .soft(
          ruleIds(
            await lintProbe(
              path,
              'import { stripDailyContent } from "@miolos/core";\nexport const strip = stripDailyContent;\n',
            ),
          ),
          path,
        )
        .toContain("no-restricted-imports");
    }
  });

  it("T-LINT-S116: import() and require() red whatever they name, since the allowlist cannot see them", async () => {
    for (const source of [
      'export const load = () => import("@miolos/db");\n',
      'export const load = () => import("../play/sync");\n',
      "export const load = (name: string) => import(name);\n",
      'export const db: unknown = require("@miolos/db");\n',
    ]) {
      for (const path of [PLAY_PATH, PLAY_FREE_PATH]) {
        expect
          .soft(ruleIds(await lintProbe(path, source)), `${path}: ${source}`)
          .toContain("no-restricted-syntax");
      }
    }
  });

  it("T-LINT-S117: browser and Node globals red; what both runtimes have stays clean", async () => {
    const globalsHit = async (name: string) =>
      ruleIds(
        await lintProbe(PLAY_PATH, `export const probe: unknown = ${name};\n`),
      ).filter((ruleId) => ruleId === "no-restricted-globals");

    for (const name of [
      "window",
      "self",
      "globalThis",
      "document",
      "navigator",
      "localStorage",
      "sessionStorage",
      "indexedDB",
      "location",
      "fetch",
      "crypto",
      "process",
      "Buffer",
    ]) {
      expect.soft(await globalsHit(name), name).toHaveLength(1);
    }
    for (const name of [
      "setTimeout",
      "clearTimeout",
      "setInterval",
      "clearInterval",
      "requestAnimationFrame",
      "cancelAnimationFrame",
      "performance",
      "console",
      "Intl",
      "Date",
    ]) {
      expect.soft(await globalsHit(name), name).toEqual([]);
    }
  });

  it("T-LINT-S123: an Intl constructor Hermes lacks reds; the three it has stay clean", async () => {
    const intlHits = async (name: string) =>
      ruleIds(
        await lintProbe(
          PLAY_PATH,
          `export const probe: unknown = new Intl.${name}("pt-BR");\n`,
        ),
      ).filter((ruleId) => ruleId === "no-restricted-syntax");

    for (const name of ["ListFormat", "PluralRules", "RelativeTimeFormat"]) {
      expect.soft(await intlHits(name), name).toHaveLength(1);
    }
    for (const name of ["Collator", "DateTimeFormat", "NumberFormat"]) {
      expect.soft(await intlHits(name), name).toEqual([]);
    }
  });

  it("T-LINT-S118: free play's bans follow it into the package, on relative paths to files that exist", async () => {
    for (const door of [
      "play/sync",
      "play/play-record",
      "play/use-play-lifecycle",
      "play/day-state",
      "play/use-record-snapshot",
      "session/bootstrap",
      "binairo/use-binairo-play",
      "sudoku/use-sudoku-play",
      "nonogram/use-nonogram-play",
      "crossword/use-crossword-play",
      "termo/use-termo-play",
      "termo/guess-client",
      "minesweeper/daily-state",
      "minesweeper/daily-record",
      "minesweeper/use-minesweeper-play",
      "queens/use-queens-play",
      "streak/streak-client",
      "stats/stats-client",
      "day/day-truth",
      "telemetry/client",
      "api/client",
      "api/use-mount-fetch",
    ]) {
      expect(
        existsSync(join(REPO_ROOT, "packages/play/src", `${door}.ts`)),
        door,
      ).toBe(true);
      const source = `import * as probe from "../${door}";\nexport const used = probe;\n`;
      expect
        .soft(ruleIds(await lintProbe(PLAY_FREE_PATH, source)), door)
        .toContain("no-restricted-imports");
      expect
        .soft(wallHits(await lintProbe(PLAY_PATH, source)), door)
        .toEqual([]);
    }
  });

  it("T-LINT-S119: a specifier out of normal form, or with a code extension, reds", async () => {
    for (const specifier of [
      "../x/../play/sync",
      "../play//sync",
      "./../play/sync",
      "../play/sync?raw",
      "../play/sync.ts",
    ]) {
      for (const path of [PLAY_PATH, PLAY_FREE_PATH]) {
        expect
          .soft(
            ruleIds(await lintProbe(path, `import "${specifier}";\n`)),
            `${path}: ${specifier}`,
          )
          .toContain("no-restricted-syntax");
      }
    }
  });

  it("T-LINT-S120: the React hooks rules reach the package's hooks", async () => {
    const conditional = [
      'import { useState } from "react";',
      "",
      "export function useProbe(on: boolean): number {",
      "  if (on) {",
      "    return useState(1)[0];",
      "  }",
      "  return 0;",
      "}",
      "",
    ].join("\n");
    const missingDependency = [
      'import { useEffect } from "react";',
      "",
      "export function useProbe(report: () => void): void {",
      "  useEffect(() => {",
      "    report();",
      "  }, []);",
      "}",
      "",
    ].join("\n");

    expect(ruleIds(await lintProbe(PLAY_PATH, conditional))).toEqual([
      "react-hooks/rules-of-hooks",
    ]);
    expect(ruleIds(await lintProbe(PLAY_PATH, missingDependency))).toEqual([
      "react-hooks/exhaustive-deps",
    ]);
  });
});

describe("apps/web reaches packages/play by its specifier (#476, ADR-0167)", () => {
  it("T-LINT-S121: a path into packages/play/src reds, relative or through node_modules, static and dynamic; the specifier is clean", async () => {
    for (const path of [WEB_PATH, WEB_TEST_PATH]) {
      for (const deep of [
        "../../../packages/play/src/play/sync",
        "../node_modules/@miolos/play/src/play/sync",
      ]) {
        for (const source of staticForms(deep)) {
          expect
            .soft(ruleIds(await lintProbe(path, source)), `${path}: ${source}`)
            .toContain("no-restricted-imports");
        }
        expect
          .soft(
            ruleIds(
              await lintProbe(
                path,
                `export const load = () => import("${deep}");\n`,
              ),
            ),
            `${path}: dynamic ${deep}`,
          )
          .toContain("no-restricted-syntax");
      }
      for (const source of [
        ...staticForms("@miolos/play/play/sync"),
        'export const load = () => import("@miolos/play/play/sync");\n',
      ]) {
        expect
          .soft(wallHits(await lintProbe(path, source)), `${path}: ${source}`)
          .toEqual([]);
      }
    }
  });

  it("T-LINT-S122: instrumentation-client.ts ships to every route, so it carries the client wall", async () => {
    const answers = 'import "@miolos/games/termo-answers";\n';

    expect(
      ruleIds(await lintProbe("apps/web/instrumentation-client.ts", answers)),
    ).toContain("no-restricted-imports");
    expect(wallHits(await lintProbe(WEB_TEST_PATH, answers))).toEqual([]);
  });
});
