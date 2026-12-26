import { describe, expect, it, vi } from "vitest";

import { lintProbe, ruleIds, wallHits } from "./lint-probe";
import { resolveSpecifier } from "./module-graph";

vi.setConfig({ testTimeout: 40_000 });

const FREE_PATH = "apps/web/src/free-play/eslint-probe.ts";

const ROUTE_PATH = "apps/web/app/modo-livre/binairo/page.tsx";

const DAILY_PATH = "apps/web/src/binairo/eslint-probe.ts";

describe("the free-play import wall (#28, ADR-0046)", () => {
  it("T-LINT-S9: the sync/record/lifecycle modules are banned from free play, clean from a daily path", async () => {
    const doors = [
      "@miolos/play/play/sync",
      "@miolos/play/play/play-record",
      "@miolos/play/play/use-play-lifecycle",
      "@miolos/play/play/day-state",
      "@miolos/play/play/use-record-snapshot",
    ];
    for (const door of doors) {
      const source = [
        `import * as banned from "${door}";`,
        "",
        "export const probe = banned;",
        "",
      ].join("\n");
      expect
        .soft(ruleIds(await lintProbe(FREE_PATH, source)), door)
        .toContain("no-restricted-imports");

      expect
        .soft(wallHits(await lintProbe(DAILY_PATH, source)), door)
        .toEqual([]);
    }
  });

  it("T-LINT-S10: termo/guess-client and both session-bootstrap shapes are banned from free play, clean from a daily path", async () => {
    const doors = [
      "@miolos/play/termo/guess-client",
      "@miolos/play/session/bootstrap",
      "../components/session-bootstrap",
    ];
    for (const door of doors) {
      expect(resolveSpecifier(FREE_PATH, door), door).not.toBeNull();
      const source = [
        `import * as banned from "${door}";`,
        "",
        "export const probe = banned;",
        "",
      ].join("\n");
      expect
        .soft(ruleIds(await lintProbe(FREE_PATH, source)), door)
        .toContain("no-restricted-imports");
      expect
        .soft(wallHits(await lintProbe(DAILY_PATH, source)), door)
        .toEqual([]);
    }
  });

  it("T-LINT-S11: the @miolos/db ROOT entry is banned from free play — stricter than the app-wide wall", async () => {
    const source = [
      'import { getTodayDaily } from "@miolos/db";',
      "",
      "export const read = getTodayDaily;",
      "",
    ].join("\n");

    expect(ruleIds(await lintProbe(FREE_PATH, source))).toContain(
      "no-restricted-imports",
    );

    expect(wallHits(await lintProbe(DAILY_PATH, source))).toEqual([]);
  });

  it("T-LINT-S12: @miolos/games/termo, the engine and the dictionary, is clean in free play; its deep path stays banned; @miolos/games/binairo is clean", async () => {
    const engine = [
      'import { evaluateGuess } from "@miolos/games/termo";',
      "",
      "export const judge = evaluateGuess;",
      "",
    ].join("\n");
    expect(wallHits(await lintProbe(FREE_PATH, engine))).toEqual([]);
    expect(wallHits(await lintProbe(ROUTE_PATH, engine))).toEqual([]);

    const deep = [
      'import * as termo from "../../../packages/games/src/termo/words";',
      "",
      "export const probe = termo;",
      "",
    ].join("\n");
    expect(ruleIds(await lintProbe(FREE_PATH, deep))).toContain(
      "no-restricted-imports",
    );

    const clean = [
      'import { generateBinairo } from "@miolos/games/binairo";',
      "",
      "export const generate = generateBinairo;",
      "",
    ].join("\n");
    expect(wallHits(await lintProbe(FREE_PATH, clean))).toEqual([]);
  });

  it("T-LINT-S58: the node_modules/@miolos symlink spellings of the Termo ban AND the db ROOT ban red from free play", async () => {
    const termoStatic = [
      'import * as termo from "../node_modules/@miolos/games/src/termo/words";',
      "",
      "export const probe = termo;",
      "",
    ].join("\n");
    expect(ruleIds(await lintProbe(FREE_PATH, termoStatic))).toContain(
      "no-restricted-imports",
    );

    const termoDynamic = [
      "export const load = () =>",
      '  import("../node_modules/@miolos/games/src/termo/words");',
      "",
    ].join("\n");
    expect(ruleIds(await lintProbe(FREE_PATH, termoDynamic))).toContain(
      "no-restricted-syntax",
    );

    const dbRootStatic = [
      'import { getTodayDaily } from "../node_modules/@miolos/db";',
      "",
      "export const read = getTodayDaily;",
      "",
    ].join("\n");
    expect(ruleIds(await lintProbe(FREE_PATH, dbRootStatic))).toContain(
      "no-restricted-imports",
    );

    const dbRootDynamic = [
      "export const load = () =>",
      '  import("../node_modules/@miolos/db");',
      "",
    ].join("\n");
    expect(ruleIds(await lintProbe(FREE_PATH, dbRootDynamic))).toContain(
      "no-restricted-syntax",
    );

    expect(wallHits(await lintProbe(DAILY_PATH, dbRootStatic))).toEqual([]);

    const clean = [
      'import { generateBinairo } from "@miolos/games/binairo";',
      "",
      "export const generate = generateBinairo;",
      "",
    ].join("\n");
    expect(wallHits(await lintProbe(FREE_PATH, clean))).toEqual([]);
  });

  it("T-LINT-S13: the app/modo-livre glob carries the same wall", async () => {
    const source = [
      'import * as sync from "@miolos/play/play/sync";',
      "",
      "export default function Page() {",
      "  return <main data-probe={String(sync)} />;",
      "}",
      "",
    ].join("\n");
    expect(ruleIds(await lintProbe(ROUTE_PATH, source))).toContain(
      "no-restricted-imports",
    );

    const clean = [
      "export default function Page() {",
      "  return <main data-play-state='generating' />;",
      "}",
      "",
    ].join("\n");
    expect(wallHits(await lintProbe(ROUTE_PATH, clean))).toEqual([]);
  });

  it("T-LINT-S14: replacement regression — the db subpath wall still fires inside free play, with the app-wide message", async () => {
    const messages = await lintProbe(
      FREE_PATH,
      [
        'import { getPublishedDailyWithSolution } from "@miolos/db/publishing";',
        "",
        "export const read = getPublishedDailyWithSolution;",
        "",
      ].join("\n"),
    );
    expect(ruleIds(messages)).toContain("no-restricted-imports");

    expect(
      messages.some((message) =>
        message.message.includes("wall-safe root entry"),
      ),
    ).toBe(true);
  });

  it("T-LINT-S15: replacement regression — the table-name literal selectors still fire inside free play", async () => {
    const stringLiteral = await lintProbe(
      FREE_PATH,
      ['export const table = "daily_puzzles";', ""].join("\n"),
    );
    expect(ruleIds(stringLiteral)).toContain("no-restricted-syntax");

    const template = await lintProbe(
      FREE_PATH,
      ["export const query = `select * from remote_config`;", ""].join("\n"),
    );
    expect(ruleIds(template)).toContain("no-restricted-syntax");
  });

  it("T-LINT-S16: dynamic-import evasions of the free-play bans red; a local dynamic import is clean", async () => {
    const doors = [
      '  import("@miolos/play/play/sync");',
      '  import("@miolos/play/play/play-record");',
      '  import("@miolos/play/binairo/use-binairo-play");',
      '  import("@miolos/db");',

      '  import("../play/conclusion-lazy");',
      '  import("../play/conclusion-chrome");',
      '  import("../play/remote-conclusion-view");',
      '  import("../play/conclusion-stats");',
      '  import("../nonogram/nonogram-conclusion");',
      '  import("../termo/termo-conclusion");',
      '  import("../play/daily-route");',
    ];
    for (const door of doors) {
      const source = ["export const load = () =>", door, ""].join("\n");
      expect
        .soft(ruleIds(await lintProbe(FREE_PATH, source)), door)
        .toContain("no-restricted-syntax");
    }

    const clean = [
      "export const load = () =>",
      '  import("./choice-picker");',
      "",
    ].join("\n");
    expect(wallHits(await lintProbe(FREE_PATH, clean))).toEqual([]);
  });

  it("T-LINT-S17: the indirect doors — daily hooks, screen roots, the conclusion modules and the daily route envelope — red from free play, clean from a daily path", async () => {
    const doors = [
      "@miolos/play/binairo/use-binairo-play",
      "@miolos/play/sudoku/use-sudoku-play",
      "@miolos/play/nonogram/use-nonogram-play",
      "../binairo/binairo-screen",
      "../sudoku/sudoku-screen",
      "../nonogram/nonogram-screen",
      "../play/conclusion-view",
      "../play/conclusion-chrome",
      "../play/remote-conclusion-view",
      "../play/conclusion-stats",

      "../play/conclusion-lazy",
      "../nonogram/nonogram-conclusion",
      "../termo/termo-conclusion",
      "../play/daily-route",
    ];
    for (const door of doors) {
      const source = [
        `import * as banned from "${door}";`,
        "",
        "export const probe = banned;",
        "",
      ].join("\n");
      expect
        .soft(ruleIds(await lintProbe(FREE_PATH, source)), door)
        .toContain("no-restricted-imports");

      expect
        .soft(wallHits(await lintProbe(DAILY_PATH, source)), door)
        .toEqual([]);
    }
  });

  it("T-LINT-S17a: the Cruzadinha's daily hook and screen root red from free play, static and dynamic; clean from a daily path", async () => {
    for (const door of [
      "@miolos/play/crossword/use-crossword-play",
      "../crossword/crossword-screen",
    ]) {
      expect(resolveSpecifier(FREE_PATH, door), door).not.toBeNull();
      const source = `import * as banned from "${door}";\n\nexport const probe = banned;\n`;
      expect
        .soft(ruleIds(await lintProbe(FREE_PATH, source)), door)
        .toContain("no-restricted-imports");
      expect
        .soft(
          ruleIds(
            await lintProbe(
              FREE_PATH,
              `export const load = () => import("${door}");\n`,
            ),
          ),
          door,
        )
        .toContain("no-restricted-syntax");
      expect
        .soft(wallHits(await lintProbe(DAILY_PATH, source)), door)
        .toEqual([]);
    }
  });

  it("T-LINT-S68: the Rainhas daily hook and screen root red from free play, static and dynamic; clean from a daily path", async () => {
    for (const door of [
      "@miolos/play/queens/use-queens-play",
      "../queens/queens-screen",
    ]) {
      const source = `import * as banned from "${door}";\n\nexport const probe = banned;\n`;
      expect
        .soft(ruleIds(await lintProbe(FREE_PATH, source)), door)
        .toContain("no-restricted-imports");
      expect
        .soft(
          ruleIds(
            await lintProbe(
              FREE_PATH,
              `export const load = () => import("${door}");\n`,
            ),
          ),
          door,
        )
        .toContain("no-restricted-syntax");
      expect
        .soft(wallHits(await lintProbe(DAILY_PATH, source)), door)
        .toEqual([]);
    }
  });

  it("T-LINT-S69: the shared daily screen shell red from free play, static and dynamic; clean from a daily path", async () => {
    const door = "../play/daily-screen";
    const source = `import * as banned from "${door}";\n\nexport const probe = banned;\n`;
    expect(ruleIds(await lintProbe(FREE_PATH, source))).toContain(
      "no-restricted-imports",
    );
    expect(
      ruleIds(
        await lintProbe(
          FREE_PATH,
          `export const load = () => import("${door}");\n`,
        ),
      ),
    ).toContain("no-restricted-syntax");
    expect(wallHits(await lintProbe(DAILY_PATH, source))).toEqual([]);
  });

  it("T-LINT-S21: the streak modules — client, hook, hub island and the bare barrel form — red from free play, clean from a daily path", async () => {
    const doors = [
      "@miolos/play/streak/streak-client",
      "@miolos/play/streak/use-streak",
      "../../app/hub-streak",
      "../streak",
    ];
    for (const door of doors) {
      const source = [
        `import * as banned from "${door}";`,
        "",
        "export const probe = banned;",
        "",
      ].join("\n");
      expect
        .soft(ruleIds(await lintProbe(FREE_PATH, source)), door)
        .toContain("no-restricted-imports");

      expect
        .soft(wallHits(await lintProbe(DAILY_PATH, source)), door)
        .toEqual([]);
    }
  });

  it("T-LINT-S22: dynamic-import evasions of the streak bans red, the bare barrel form included; a local dynamic import stays clean", async () => {
    const doors = [
      '  import("@miolos/play/streak/streak-client");',
      '  import("@miolos/play/streak/use-streak");',
      '  import("../../app/hub-streak");',
      '  import("../streak");',
    ];
    for (const door of doors) {
      const source = ["export const load = () =>", door, ""].join("\n");
      expect
        .soft(ruleIds(await lintProbe(FREE_PATH, source)), door)
        .toContain("no-restricted-syntax");
    }

    const clean = [
      "export const load = () =>",
      '  import("./choice-picker");',
      "",
    ].join("\n");
    expect(wallHits(await lintProbe(FREE_PATH, clean))).toEqual([]);
  });

  it("T-LINT-S24: the hub page and hub-day-state — one-hop doors to day-state and the streak — red from free play, clean from a daily path", async () => {
    const doors = ["../../app/page", "../../app/hub-day-state"];
    for (const door of doors) {
      const source = [
        `import * as banned from "${door}";`,
        "",
        "export const probe = banned;",
        "",
      ].join("\n");
      expect
        .soft(ruleIds(await lintProbe(FREE_PATH, source)), door)
        .toContain("no-restricted-imports");

      expect
        .soft(wallHits(await lintProbe(DAILY_PATH, source)), door)
        .toEqual([]);
    }
  });

  it("T-LINT-S25: dynamic-import evasions of the hub-page bans red; a local dynamic import stays clean", async () => {
    const doors = [
      '  import("../../app/page");',
      '  import("../../app/hub-day-state");',
    ];
    for (const door of doors) {
      const source = ["export const load = () =>", door, ""].join("\n");
      expect
        .soft(ruleIds(await lintProbe(FREE_PATH, source)), door)
        .toContain("no-restricted-syntax");
    }

    const clean = [
      "export const load = () =>",
      '  import("./choice-picker");',
      "",
    ].join("\n");
    expect(wallHits(await lintProbe(FREE_PATH, clean))).toEqual([]);
  });

  it("T-LINT-S26: the attach modules — client, hook and the bare barrel form — red from free play, clean from a daily path", async () => {
    const doors = [
      "../attach/attach-client",
      "../attach/use-attach-state",
      "../attach",
    ];
    for (const door of doors) {
      const source = [
        `import * as banned from "${door}";`,
        "",
        "export const probe = banned;",
        "",
      ].join("\n");
      expect
        .soft(ruleIds(await lintProbe(FREE_PATH, source)), door)
        .toContain("no-restricted-imports");

      expect
        .soft(wallHits(await lintProbe(DAILY_PATH, source)), door)
        .toEqual([]);
    }
  });

  it("T-LINT-S27: dynamic-import evasions of the attach bans red, the bare barrel form included; a local dynamic import stays clean", async () => {
    const doors = [
      '  import("../attach/attach-client");',
      '  import("../attach/use-attach-state");',
      '  import("../attach");',
      '  import("../../app/hub-attach");',
    ];
    for (const door of doors) {
      const source = ["export const load = () =>", door, ""].join("\n");
      expect
        .soft(ruleIds(await lintProbe(FREE_PATH, source)), door)
        .toContain("no-restricted-syntax");
    }

    const clean = [
      "export const load = () =>",
      '  import("./choice-picker");',
      "",
    ].join("\n");
    expect(wallHits(await lintProbe(FREE_PATH, clean))).toEqual([]);
  });

  it("T-LINT-S28: the hub-attach island — one hop from the hub page and the attach client — red from free play, clean from a daily path", async () => {
    const source = [
      'import * as banned from "../../app/hub-attach";',
      "",
      "export const probe = banned;",
      "",
    ].join("\n");
    expect(ruleIds(await lintProbe(FREE_PATH, source))).toContain(
      "no-restricted-imports",
    );
    expect(wallHits(await lintProbe(DAILY_PATH, source))).toEqual([]);
  });

  it("T-LINT-S49: the onboarding modules — client, hook, bare barrel form and the hub island — red from free play through BOTH arms, static and dynamic; clean from a daily path", async () => {
    const doors = [
      "../onboarding/onboarding-client",
      "../onboarding/use-onboarding-state",
      "../onboarding",
      "@miolos/play/onboarding/onboarding-client",
      "@miolos/play/onboarding/use-onboarding-state",
      "../../app/hub-onboarding",
    ];
    for (const door of doors) {
      const source = [
        `import * as banned from "${door}";`,
        "",
        "export const probe = banned;",
        "",
      ].join("\n");
      expect
        .soft(ruleIds(await lintProbe(FREE_PATH, source)), door)
        .toContain("no-restricted-imports");

      expect
        .soft(wallHits(await lintProbe(DAILY_PATH, source)), door)
        .toEqual([]);
    }

    for (const door of doors) {
      const source = [
        "export const load = () =>",
        `  import("${door}");`,
        "",
      ].join("\n");
      expect
        .soft(ruleIds(await lintProbe(FREE_PATH, source)), `dynamic ${door}`)
        .toContain("no-restricted-syntax");
    }
    const clean = [
      "export const load = () =>",
      '  import("./choice-picker");',
      "",
    ].join("\n");
    expect(wallHits(await lintProbe(FREE_PATH, clean))).toEqual([]);
  });

  it("T-LINT-S50: the push modules — client, hook, bare barrel form and the prompt card — red from free play through BOTH arms, static and dynamic; clean from a daily path", async () => {
    const doors = [
      "../push/push-client",
      "../push/use-push-state",
      "../push",
      "../play/push-prompt-card",
    ];
    for (const door of doors) {
      const source = [
        `import * as banned from "${door}";`,
        "",
        "export const probe = banned;",
        "",
      ].join("\n");
      expect
        .soft(ruleIds(await lintProbe(FREE_PATH, source)), door)
        .toContain("no-restricted-imports");

      expect
        .soft(wallHits(await lintProbe(DAILY_PATH, source)), door)
        .toEqual([]);
    }

    for (const door of doors) {
      const source = [
        "export const load = () =>",
        `  import("${door}");`,
        "",
      ].join("\n");
      expect
        .soft(ruleIds(await lintProbe(FREE_PATH, source)), `dynamic ${door}`)
        .toContain("no-restricted-syntax");
    }
    const clean = [
      "export const load = () =>",
      '  import("./choice-picker");',
      "",
    ].join("\n");
    expect(wallHits(await lintProbe(FREE_PATH, clean))).toEqual([]);
  });

  it("T-LINT-S31: the stats modules and the /estatisticas screen root — the bare barrel form included — red from free play, clean from a daily path", async () => {
    const doors = [
      "@miolos/play/stats/stats-client",
      "@miolos/play/stats/use-stats",
      "@miolos/play/stats/use-stats-calendar",
      "@miolos/play/stats/time-buckets",
      "../stats",
      "../../app/estatisticas/page",
    ];
    for (const door of doors) {
      const source = [
        `import * as banned from "${door}";`,
        "",
        "export const probe = banned;",
        "",
      ].join("\n");
      expect
        .soft(ruleIds(await lintProbe(FREE_PATH, source)), door)
        .toContain("no-restricted-imports");

      expect
        .soft(wallHits(await lintProbe(DAILY_PATH, source)), door)
        .toEqual([]);
    }
  });

  it("T-LINT-S32: dynamic-import evasions of the stats bans red, the bare barrel form included; a local dynamic import stays clean", async () => {
    const doors = [
      '  import("@miolos/play/stats/stats-client");',
      '  import("@miolos/play/stats/use-stats-calendar");',
      '  import("../stats");',
      '  import("../../app/estatisticas/page");',
    ];
    for (const door of doors) {
      const source = ["export const load = () =>", door, ""].join("\n");
      expect
        .soft(ruleIds(await lintProbe(FREE_PATH, source)), door)
        .toContain("no-restricted-syntax");
    }

    const clean = [
      "export const load = () =>",
      '  import("./choice-picker");',
      "",
    ].join("\n");
    expect(wallHits(await lintProbe(FREE_PATH, clean))).toEqual([]);
  });

  it("T-LINT-S33: the medals modules — client, hook and the bare barrel form — red from free play, clean from a daily path", async () => {
    const doors = [
      "../medals/medals-client",
      "../medals/use-medals",
      "../medals",
    ];
    for (const door of doors) {
      const source = [
        `import * as banned from "${door}";`,
        "",
        "export const probe = banned;",
        "",
      ].join("\n");
      expect
        .soft(ruleIds(await lintProbe(FREE_PATH, source)), door)
        .toContain("no-restricted-imports");

      expect
        .soft(wallHits(await lintProbe(DAILY_PATH, source)), door)
        .toEqual([]);
    }
  });

  it("T-LINT-S34: dynamic-import evasions of the medals bans red, the bare barrel form included; a local dynamic import stays clean", async () => {
    const doors = [
      '  import("../medals/medals-client");',
      '  import("../medals/use-medals");',
      '  import("../medals");',
    ];
    for (const door of doors) {
      const source = ["export const load = () =>", door, ""].join("\n");
      expect
        .soft(ruleIds(await lintProbe(FREE_PATH, source)), door)
        .toContain("no-restricted-syntax");
    }

    const clean = [
      "export const load = () =>",
      '  import("./choice-picker");',
      "",
    ].join("\n");
    expect(wallHits(await lintProbe(FREE_PATH, clean))).toEqual([]);
  });

  it("T-LINT-S886: the account modules — deletion, the usage-data choice and the bare barrel form — red from free play, clean from a daily path", async () => {
    for (const door of [
      "@miolos/play/account/delete-account",
      "@miolos/play/account/telemetry-client",
      "../account/google-client",
      "../account",
    ]) {
      const source = [
        `import * as banned from "${door}";`,
        "",
        "export const probe = banned;",
        "",
      ].join("\n");
      expect
        .soft(ruleIds(await lintProbe(FREE_PATH, source)), door)
        .toContain("no-restricted-imports");
      expect
        .soft(wallHits(await lintProbe(DAILY_PATH, source)), door)
        .toEqual([]);

      const lazy = `export const load = () => import("${door}");\n`;
      expect
        .soft(ruleIds(await lintProbe(FREE_PATH, lazy)), `dynamic ${door}`)
        .toContain("no-restricted-syntax");
      expect
        .soft(wallHits(await lintProbe(DAILY_PATH, lazy)), `dynamic ${door}`)
        .toEqual([]);
    }
  });

  it("T-LINT-S35: the archive modules — the screens, the panel and the bare barrel form — red from free play, clean from a daily path", async () => {
    const doors = [
      "../archive/sudoku-screen",
      "../archive/late-result",
      "../archive/chrome",
      "../archive",
      "../../app/arquivo/page",

      "../../app/arquivo/archive-body",
    ];
    for (const door of doors) {
      const source = [
        `import * as banned from "${door}";`,
        "",
        "export const probe = banned;",
        "",
      ].join("\n");
      expect
        .soft(ruleIds(await lintProbe(FREE_PATH, source)), door)
        .toContain("no-restricted-imports");

      expect
        .soft(wallHits(await lintProbe(DAILY_PATH, source)), door)
        .toEqual([]);
    }
  });

  it("T-LINT-S36: dynamic-import evasions of the archive bans red, the bare barrel form included; a local dynamic import stays clean", async () => {
    const doors = [
      '  import("../archive/sudoku-screen");',
      '  import("../archive/late-result");',
      '  import("../archive");',
      '  import("../../app/arquivo/page");',
    ];
    for (const door of doors) {
      const source = ["export const load = () =>", door, ""].join("\n");
      expect
        .soft(ruleIds(await lintProbe(FREE_PATH, source)), door)
        .toContain("no-restricted-syntax");
    }

    const clean = [
      "export const load = () =>",
      '  import("./choice-picker");',
      "",
    ].join("\n");
    expect(wallHits(await lintProbe(FREE_PATH, clean))).toEqual([]);
  });

  it("T-LINT-S39: play/share-text AND play/share-button are banned from free play, clean from a daily path", async () => {
    const source = [
      'import { buildShareText } from "@miolos/play/play/share-text";',
      "",
      "export const probe = buildShareText;",
      "",
    ].join("\n");

    expect(ruleIds(await lintProbe(FREE_PATH, source))).toContain(
      "no-restricted-imports",
    );
    expect(ruleIds(await lintProbe(ROUTE_PATH, source))).toContain(
      "no-restricted-imports",
    );

    expect(wallHits(await lintProbe(DAILY_PATH, source))).toEqual([]);

    const button = [
      'import { ShareButton } from "../play/share-button";',
      "",
      "export const probe = ShareButton;",
      "",
    ].join("\n");
    expect(ruleIds(await lintProbe(FREE_PATH, button))).toContain(
      "no-restricted-imports",
    );
    expect(ruleIds(await lintProbe(ROUTE_PATH, button))).toContain(
      "no-restricted-imports",
    );

    expect(wallHits(await lintProbe(DAILY_PATH, button))).toEqual([]);
  });

  it("T-LINT-S40: the dynamic-import evasion of the share-text and share-button bans reds; a local dynamic import stays clean", async () => {
    for (const specifier of [
      "@miolos/play/play/share-text",
      "../play/share-text",
      "../play/share-button",
    ]) {
      const dynamic = [
        "export const load = () =>",
        `  import("${specifier}");`,
        "",
      ].join("\n");
      expect
        .soft(ruleIds(await lintProbe(FREE_PATH, dynamic)), specifier)
        .toContain("no-restricted-syntax");
    }
    const source = [
      "export const load = () =>",
      '  import("@miolos/play/play/share-text");',
      "",
    ].join("\n");
    expect(ruleIds(await lintProbe(FREE_PATH, source))).toContain(
      "no-restricted-syntax",
    );

    const clean = [
      "export const load = () =>",
      '  import("./share-nothing");',
      "",
    ].join("\n");
    expect(wallHits(await lintProbe(FREE_PATH, clean))).toEqual([]);
  });

  it.each([
    ["T-LINT-S846", "@miolos/play/play/conclusion-day"],
    ["T-LINT-S847", "@miolos/play/stats/stats-bars"],
    ["T-LINT-S848", "@miolos/play/stats/result-stats"],
    ["T-LINT-S851", "@miolos/play/play/stamp-face"],
    ["T-LINT-S852", "@miolos/play/nonogram/day-picture"],
  ])(
    "%s: %s is banned from free play, static and dynamic, clean from a daily path",
    async (_id, specifier) => {
      const fixed = `import * as banned from "${specifier}";\n\nexport const probe = banned;\n`;
      const dynamic = `export const load = () => import("${specifier}");\n`;

      for (const path of [FREE_PATH, ROUTE_PATH]) {
        expect
          .soft(ruleIds(await lintProbe(path, fixed)), path)
          .toContain("no-restricted-imports");
        expect
          .soft(ruleIds(await lintProbe(path, dynamic)), path)
          .toContain("no-restricted-syntax");
      }
      expect(wallHits(await lintProbe(DAILY_PATH, fixed))).toEqual([]);
    },
  );

  it("T-LINT-S47: the day modules — client, store and the bare barrel form — red from free play, clean from a daily path", async () => {
    const doors = [
      "@miolos/play/day/day-client",
      "@miolos/play/day/day-truth",
      "../day",
    ];
    for (const door of doors) {
      const source = [
        `import * as banned from "${door}";`,
        "",
        "export const probe = banned;",
        "",
      ].join("\n");
      expect
        .soft(ruleIds(await lintProbe(FREE_PATH, source)), door)
        .toContain("no-restricted-imports");

      expect
        .soft(wallHits(await lintProbe(DAILY_PATH, source)), door)
        .toEqual([]);
    }

    for (const neighbour of [
      "@miolos/play/play/day-state",
      "../../app/hub-day-state",
    ]) {
      const source = [
        `import * as ok from "${neighbour}";`,
        "",
        "export const probe = ok;",
        "",
      ].join("\n");
      expect
        .soft(wallHits(await lintProbe(DAILY_PATH, source)), neighbour)
        .toEqual([]);
    }
  });

  it("T-LINT-S48: dynamic-import evasions of the day bans red, the bare barrel form included; a local dynamic import stays clean", async () => {
    const doors = [
      '  import("@miolos/play/day/day-client");',
      '  import("@miolos/play/day/day-truth");',
      '  import("../day");',
    ];
    for (const door of doors) {
      const source = ["export const load = () =>", door, ""].join("\n");
      expect
        .soft(ruleIds(await lintProbe(FREE_PATH, source)), door)
        .toContain("no-restricted-syntax");
    }

    const clean = [
      "export const load = () =>",
      '  import("./choice-picker");',
      "",
    ].join("\n");
    expect(wallHits(await lintProbe(FREE_PATH, clean))).toEqual([]);
  });

  it("T-LINT-S52: the telemetry relay client — and the bare barrel form — red from free play through BOTH arms, static and dynamic; clean from a daily path", async () => {
    const doors = ["@miolos/play/telemetry/client", "../telemetry"];
    for (const door of doors) {
      const source = [
        `import * as banned from "${door}";`,
        "",
        "export const probe = banned;",
        "",
      ].join("\n");
      expect
        .soft(ruleIds(await lintProbe(FREE_PATH, source)), door)
        .toContain("no-restricted-imports");

      expect
        .soft(ruleIds(await lintProbe(ROUTE_PATH, source)), `route ${door}`)
        .toContain("no-restricted-imports");

      expect
        .soft(wallHits(await lintProbe(DAILY_PATH, source)), door)
        .toEqual([]);
    }

    for (const door of doors) {
      const source = [
        "export const load = () =>",
        `  import("${door}");`,
        "",
      ].join("\n");
      expect
        .soft(ruleIds(await lintProbe(FREE_PATH, source)), `dynamic ${door}`)
        .toContain("no-restricted-syntax");
    }

    const clean = [
      "export const load = () =>",
      '  import("./choice-picker");',
      "",
    ].join("\n");
    expect(wallHits(await lintProbe(FREE_PATH, clean))).toEqual([]);
  });

  it("T-LINT-S61: the shared authenticated mount fetch and API client — and the bare barrel form — red from free play through BOTH arms, static and dynamic; clean from a daily path", async () => {
    const doors = [
      "@miolos/play/api/use-mount-fetch",
      "@miolos/play/api/client",
      "../api",
    ];
    for (const door of doors) {
      const source = [
        `import * as banned from "${door}";`,
        "",
        "export const probe = banned;",
        "",
      ].join("\n");
      expect
        .soft(ruleIds(await lintProbe(FREE_PATH, source)), door)
        .toContain("no-restricted-imports");

      expect
        .soft(ruleIds(await lintProbe(ROUTE_PATH, source)), `route ${door}`)
        .toContain("no-restricted-imports");

      expect
        .soft(wallHits(await lintProbe(DAILY_PATH, source)), door)
        .toEqual([]);
    }

    for (const door of doors) {
      const source = [
        "export const load = () =>",
        `  import("${door}");`,
        "",
      ].join("\n");
      expect
        .soft(ruleIds(await lintProbe(FREE_PATH, source)), `dynamic ${door}`)
        .toContain("no-restricted-syntax");
    }

    const clean = [
      "export const load = () =>",
      '  import("./choice-picker");',
      "",
    ].join("\n");
    expect(wallHits(await lintProbe(FREE_PATH, clean))).toEqual([]);
  });

  it("T-LINT-S18: the free-play directory's LEGAL surface lints clean — the wall is not a blanket ban", async () => {
    const clean = [
      'import { generateBinairo } from "@miolos/games/binairo";',
      'import { nextHint } from "@miolos/play/play/grid-hint";',
      'import { countFilled } from "@miolos/play/play/progress";',
      'import { accentVars } from "../play/accent";',
      'import { initPlayState } from "@miolos/play/binairo/state";',
      'import { messages, routes } from "@miolos/play/i18n";',
      "",
      "export const legal = {",
      "  generateBinairo,",
      "  nextHint,",
      "  countFilled,",
      "  accentVars,",
      "  initPlayState,",
      "  messages,",
      "  routes,",
      "};",
      "",
    ].join("\n");

    expect(wallHits(await lintProbe(FREE_PATH, clean))).toEqual([]);
  });

  it("T-LINT-S64: free play reaches termo/ only through the modules it reuses: the daily Termo modules and any new termo/ module red, static and dynamic, in the app and in the package", async () => {
    const daily = [
      "../termo/termo-screen",
      "../termo/termo-conclusion",
      "@miolos/play/termo/use-termo-play",
      "@miolos/play/termo/guess-client",
    ];
    for (const door of daily) {
      expect(resolveSpecifier(FREE_PATH, door), door).not.toBeNull();
    }
    const doors: [string, string][] = [];
    for (const door of [
      ...daily,
      "../termo/new-thing",
      "@miolos/play/termo/new-thing",
    ]) {
      doors.push(
        [FREE_PATH, `import "${door}";\n`],
        [FREE_PATH, `export const load = () => import("${door}");\n`],
        [ROUTE_PATH, `import "${door.replace(/^\.\./, "../../../src")}";\n`],
      );
    }
    doors.push(
      [FREE_PATH, 'import "../termo";\n'],
      [FREE_PATH, 'import "../termo/";\n'],
      [FREE_PATH, 'export const load = () => import("../termo/");\n'],
      [
        FREE_PATH,
        'export const load = () => import("../Termo/termo-screen");\n',
      ],
      [FREE_PATH, 'import "../Termo/termo-screen";\n'],
    );
    for (const [path, source] of doors) {
      expect
        .soft(wallHits(await lintProbe(path, source)), `${source} @ ${path}`)
        .toHaveLength(1);
    }

    expect(
      wallHits(
        await lintProbe(
          "apps/web/app/termo/page.tsx",
          'import "../../src/termo/termo-screen";\n',
        ),
      ),
    ).toEqual([]);
  });

  it("T-LINT-S71: the reused termo/ modules lint clean from free play, in the app and in the package", async () => {
    for (const door of [
      "../termo/board",
      "../termo/keyboard",
      "../termo/play-view",
      "@miolos/play/termo/key-rows",
      "@miolos/play/termo/row-view",
      "@miolos/play/termo/state",
      "@miolos/play/termo/types",
      "@miolos/play/termo/use-termo-board",
      "../termo/termo-board.module.css",
    ]) {
      if (!door.endsWith(".css")) {
        expect(resolveSpecifier(FREE_PATH, door), door).not.toBeNull();
      }
      for (const [path, source] of [
        [FREE_PATH, `import "${door}";\n`],
        [ROUTE_PATH, `import "${door.replace(/^\.\./, "../../../src")}";\n`],
      ] as const) {
        expect
          .soft(wallHits(await lintProbe(path, source)), `${source} @ ${path}`)
          .toEqual([]);
      }
    }
    for (const door of [
      "../termo/layout",
      "../termo/termo-board",
      "../termo/termo-view",
      "../termo/use-termo-haptics",
    ]) {
      expect
        .soft(wallHits(await lintProbe(FREE_PATH, `import "${door}";\n`)), door)
        .toHaveLength(1);
    }
    expect(
      wallHits(
        await lintProbe(
          "packages/play/src/free-play/eslint-probe.ts",
          'import "../termo/termo-board";\n',
        ),
      ),
    ).toHaveLength(1);
  });

  it("T-LINT-S67: packages/play's use-free-crossword.ts alone may import @miolos/games/crossword statically; any other free-play or daily path, a dynamic import, the record and daily modules and every other walled engine stay red", async () => {
    const exempt = "packages/play/src/free-play/use-free-crossword.ts";
    const source =
      'import { generateCrossword } from "@miolos/games/crossword";\n\nexport const make = generateCrossword;\n';

    expect(wallHits(await lintProbe(exempt, source))).toEqual([]);
    for (const path of [
      FREE_PATH,
      ROUTE_PATH,
      DAILY_PATH,
      "apps/web/src/free-play/use-free-crossword.ts",
      "packages/play/src/free-play/eslint-probe.ts",
      "packages/play/src/crossword/eslint-probe.ts",
    ]) {
      expect
        .soft(ruleIds(await lintProbe(path, source)), path)
        .toContain("no-restricted-imports");
    }
    expect(
      ruleIds(
        await lintProbe(
          exempt,
          'export const load = () => import("@miolos/games/crossword");\n',
        ),
      ),
    ).toContain("no-restricted-syntax");
    for (const door of [
      "../play/sync",
      "../crossword/use-crossword-play",
      "@miolos/games/nonogram-colors",
      "@miolos/games/sudoku-variants",
      "@miolos/games/colored-nonogram",
      "@miolos/games/termo-answers",
    ]) {
      expect
        .soft(ruleIds(await lintProbe(exempt, `import "${door}";\n`)), door)
        .toContain("no-restricted-imports");
    }
  });

  it("T-LINT-S67a: packages/play's use-free-sudoku.ts and generate-sudoku.ts alone may import @miolos/games/sudoku-variants statically; any other free-play or daily path, a dynamic import, the record and daily modules and every other walled engine stay red", async () => {
    const exempt = "packages/play/src/free-play/use-free-sudoku.ts";
    const source =
      'import { generateSudokuVariant } from "@miolos/games/sudoku-variants";\n\nexport const make = generateSudokuVariant;\n';

    for (const path of [
      exempt,
      "packages/play/src/free-play/generate-sudoku.ts",
    ]) {
      expect.soft(wallHits(await lintProbe(path, source)), path).toEqual([]);
    }
    for (const path of [
      FREE_PATH,
      ROUTE_PATH,
      DAILY_PATH,
      "apps/web/src/free-play/use-free-sudoku.ts",
      "packages/play/src/free-play/eslint-probe.ts",
      "packages/play/src/sudoku/eslint-probe.ts",
    ]) {
      expect
        .soft(ruleIds(await lintProbe(path, source)), path)
        .toContain("no-restricted-imports");
    }
    expect(
      ruleIds(
        await lintProbe(
          exempt,
          'export const load = () => import("@miolos/games/sudoku-variants");\n',
        ),
      ),
    ).toContain("no-restricted-syntax");
    for (const door of [
      "../play/sync",
      "../sudoku/use-sudoku-play",
      "@miolos/games/crossword",
      "@miolos/games/nonogram-colors",
      "@miolos/games/colored-nonogram",
      "@miolos/games/termo-answers",
    ]) {
      expect
        .soft(ruleIds(await lintProbe(exempt, `import "${door}";\n`)), door)
        .toContain("no-restricted-imports");
    }
  });
});

describe("the picture tones are walled to free play's Nonogram hook (T-LINT-S284)", () => {
  const EXEMPT = "packages/play/src/free-play/use-free-nonogram.ts";
  const STATIC =
    'import { motifTones } from "@miolos/games/nonogram-colors";\n\nexport const tones = motifTones;\n';

  it("clean statically at the hook alone, red at every other free-play, daily and Cores path, red dynamically there", async () => {
    expect(wallHits(await lintProbe(EXEMPT, STATIC))).toEqual([]);
    for (const path of [
      FREE_PATH,
      ROUTE_PATH,
      DAILY_PATH,
      "apps/web/src/free-play/use-free-nonogram.ts",
      "packages/play/src/free-play/eslint-probe.ts",
      "packages/play/src/nonogram/eslint-probe.ts",
      "packages/play/src/colored-nonogram/eslint-probe.ts",
    ]) {
      expect
        .soft(ruleIds(await lintProbe(path, STATIC)), path)
        .toContain("no-restricted-imports");
    }
    expect(
      ruleIds(
        await lintProbe(
          EXEMPT,
          'export const load = () => import("@miolos/games/nonogram-colors");\n',
        ),
      ),
    ).toContain("no-restricted-syntax");
  });

  it("the hook still reaches no record module, no daily hook and no other walled engine", async () => {
    for (const door of [
      "../play/sync",
      "../nonogram/use-nonogram-play",
      "@miolos/games/crossword",
      "@miolos/games/sudoku-variants",
      "@miolos/games/colored-nonogram",
      "@miolos/games/termo-answers",
    ]) {
      expect
        .soft(ruleIds(await lintProbe(EXEMPT, `import "${door}";\n`)), door)
        .toContain("no-restricted-imports");
    }
  });
});

describe("the free Termo pool is walled to free play's Termo hook (T-LINT-S545)", () => {
  const EXEMPT = "packages/play/src/free-play/use-free-termo.ts";
  const STATIC =
    'import { drawFreeTermoWords } from "@miolos/games/termo-free";\n\nexport const draw = drawFreeTermoWords;\n';
  const DYNAMIC =
    'export const load = () => import("@miolos/games/termo-free");\n';
  const ELSEWHERE = [
    FREE_PATH,
    ROUTE_PATH,
    DAILY_PATH,
    "apps/web/app/termo/page.tsx",
    "apps/web/src/termo/eslint-probe.ts",
    "apps/web/src/free-play/use-free-termo.ts",
    "packages/play/src/free-play/eslint-probe.ts",
    "packages/play/src/termo/eslint-probe.ts",
  ];

  it("clean statically at the hook alone, red at every other free-play and daily path, red dynamically everywhere", async () => {
    expect(wallHits(await lintProbe(EXEMPT, STATIC))).toEqual([]);
    for (const path of ELSEWHERE) {
      expect
        .soft(ruleIds(await lintProbe(path, STATIC)), path)
        .toContain("no-restricted-imports");
    }
    for (const path of [EXEMPT, ...ELSEWHERE]) {
      expect
        .soft(ruleIds(await lintProbe(path, DYNAMIC)), path)
        .toContain("no-restricted-syntax");
    }
  });

  it("the hook still reaches no record module, no daily hook, no guess client and no other walled engine", async () => {
    for (const door of [
      "../play/sync",
      "../termo/use-termo-play",
      "../termo/guess-client",
      "@miolos/games/crossword",
      "@miolos/games/nonogram-colors",
      "@miolos/games/sudoku-variants",
      "@miolos/games/colored-nonogram",
      "@miolos/games/termo-answers",
    ]) {
      expect
        .soft(ruleIds(await lintProbe(EXEMPT, `import "${door}";\n`)), door)
        .toContain("no-restricted-imports");
    }
  });
});

describe("the coloured Nonogram engine is walled to its chunk, statically and dynamically (T-LINT-S72)", () => {
  const STATIC =
    'import { generateColoredNonogram } from "@miolos/games/colored-nonogram";\n\nexport const make = generateColoredNonogram;\n';
  const DYNAMIC =
    'export const load = () => import("@miolos/games/colored-nonogram");\n';
  const WEB_IMPORTER = "apps/web/src/colored-nonogram/eslint-probe.ts";
  const PLAY_IMPORTERS = [
    "packages/play/src/colored-nonogram/eslint-probe.ts",
    "packages/play/src/free-play/use-free-colored-nonogram.ts",
  ];
  const IMPORTERS = [WEB_IMPORTER, ...PLAY_IMPORTERS];

  it("red everywhere else in the app and the package, the tones importer and the route included", async () => {
    for (const path of [
      FREE_PATH,
      ROUTE_PATH,
      DAILY_PATH,
      "apps/web/src/free-play/use-free-colored-nonogram.ts",
      "apps/web/src/nonogram/eslint-probe.ts",
      "packages/play/src/free-play/eslint-probe.ts",
      "packages/play/src/free-play/use-free-nonogram.ts",
      "packages/play/src/nonogram/eslint-probe.ts",
    ]) {
      expect
        .soft(ruleIds(await lintProbe(path, STATIC)), path)
        .toContain("no-restricted-imports");
    }
  });

  it("clean statically at its importers, red dynamically there and everywhere", async () => {
    for (const path of IMPORTERS) {
      expect.soft(wallHits(await lintProbe(path, STATIC)), path).toEqual([]);
    }
    for (const path of [...IMPORTERS, FREE_PATH, DAILY_PATH]) {
      expect
        .soft(ruleIds(await lintProbe(path, DYNAMIC)), path)
        .toContain("no-restricted-syntax");
    }
  });

  it("every importer carries the free-play wall and refuses the other walled engines", async () => {
    const engines = [
      "@miolos/games/crossword",
      "@miolos/games/nonogram-colors",
      "@miolos/games/sudoku-variants",
      "@miolos/games/termo-answers",
    ];
    const doors = [
      ...["@miolos/play/play/sync", ...engines].map((door) => [
        WEB_IMPORTER,
        door,
      ]),
      ...PLAY_IMPORTERS.flatMap((path) =>
        ["../play/sync", "../nonogram/use-nonogram-play", ...engines].map(
          (door) => [path, door],
        ),
      ),
    ] as [string, string][];
    for (const [path, door] of doors) {
      expect
        .soft(
          ruleIds(await lintProbe(path, `import "${door}";\n`)),
          `${path} ${door}`,
        )
        .toContain("no-restricted-imports");
    }
  });

  it("the Cores modules are red outside free play and their own folder, by relative path and by package specifier", async () => {
    const doors = [
      "../colored-nonogram/board",
      "../free-play/colored-nonogram-free-screen",
      "@miolos/play/colored-nonogram/state",
      "@miolos/play/free-play/use-free-colored-nonogram",
    ];
    for (const door of doors) {
      const source = `import * as cores from "${door}";\n\nexport const probe = cores;\n`;
      for (const path of [
        DAILY_PATH,
        ROUTE_PATH,
        "apps/web/src/nonogram/eslint-probe.ts",
        "apps/web/src/og/eslint-probe.ts",
        "apps/web/app/modo-livre/nonogram/opengraph-image.tsx",
      ]) {
        expect
          .soft(ruleIds(await lintProbe(path, source)), `${path} ${door}`)
          .toContain("no-restricted-imports");
      }
      expect
        .soft(wallHits(await lintProbe(FREE_PATH, source)), door)
        .toEqual([]);
    }
  });

  it("inside the package they are red from every module but their own folder and hook, a sibling import of the hook included", async () => {
    const reaches = (door: string) =>
      `import * as cores from "${door}";\n\nexport const probe = cores;\n`;
    const state = "../colored-nonogram/state";
    const hook = "../free-play/use-free-colored-nonogram";
    const sibling = "./use-free-colored-nonogram";
    for (const [path, doors] of [
      ["packages/play/src/nonogram/eslint-probe.ts", [state, hook]],
      ["packages/play/src/play/eslint-probe.ts", [state, hook]],
      ["packages/play/src/free-play/eslint-probe.ts", [state, sibling]],
      ["packages/play/src/free-play/use-free-nonogram.ts", [state, sibling]],
      ["packages/play/src/free-play/use-free-sudoku.ts", [state, sibling]],
      ["packages/play/src/free-play/use-free-termo.ts", [state, sibling]],
      ["packages/play/src/free-play/use-free-crossword.ts", [state, sibling]],
    ] as const) {
      for (const door of doors) {
        expect
          .soft(
            ruleIds(await lintProbe(path, reaches(door))),
            `${path} ${door}`,
          )
          .toContain("no-restricted-imports");
      }
    }
    expect(
      wallHits(
        await lintProbe(
          "packages/play/src/free-play/use-free-colored-nonogram.ts",
          reaches(state),
        ),
      ),
    ).toEqual([]);
  });
});

describe("the daily Campo Minado is walled off free play, statically and dynamically (T-LINT-S73)", () => {
  const DAILY_DOORS = [
    "@miolos/play/minesweeper/daily-state",
    "@miolos/play/minesweeper/daily-record",
    "@miolos/play/minesweeper/use-minesweeper-play",
    "../minesweeper/minesweeper-screen",
    "../minesweeper/minesweeper-conclusion",
  ];
  const FREE_PLAY_PATHS = [
    FREE_PATH,
    "apps/web/src/free-play/minesweeper-free-screen.tsx",
    "apps/web/app/modo-livre/campo-minado/page.tsx",
  ];

  const SHARED_DOORS = [
    "../minesweeper/minefield",
    "../minesweeper/finished-minefield",
    "@miolos/play/minesweeper/state",
    "@miolos/play/minesweeper/use-minesweeper",
    "@miolos/play/minesweeper/free-messages",
  ];

  it("every door probed is a file", () => {
    for (const door of [...DAILY_DOORS, ...SHARED_DOORS]) {
      expect.soft(resolveSpecifier(FREE_PATH, door), door).not.toBeNull();
    }
  });

  it("red from free play by static and dynamic import", async () => {
    for (const door of DAILY_DOORS) {
      for (const path of FREE_PLAY_PATHS) {
        expect
          .soft(
            ruleIds(await lintProbe(path, `import "${door}";\n`)),
            `${path} ${door}`,
          )
          .toContain("no-restricted-imports");
        expect
          .soft(
            ruleIds(
              await lintProbe(
                path,
                `export const load = () => import("${door}");\n`,
              ),
            ),
            `${path} ${door}`,
          )
          .toContain("no-restricted-syntax");
      }
    }
  });

  it("the shared board and free-play state stay clean for free play", async () => {
    for (const door of SHARED_DOORS) {
      expect
        .soft(wallHits(await lintProbe(FREE_PATH, `import "${door}";\n`)), door)
        .toEqual([]);
    }
  });
});
