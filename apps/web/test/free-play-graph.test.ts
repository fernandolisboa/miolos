import { existsSync, readdirSync, readFileSync } from "node:fs";
import { dirname, join, relative } from "node:path";

import { describe, expect, it, vi } from "vitest";

import { lintProbe, WALL_RULES } from "./lint-probe";
import {
  closureOf,
  REPO_ROOT,
  resolveSpecifier,
  routesReaching,
  valueClosureOf,
  valueSpecifiersOf,
} from "./module-graph";
import { webSources, withoutComments } from "./ts-source";

const FREE_PLAY_PROBE = "apps/web/src/free-play/eslint-probe.ts";
const CROSSWORD_IMPORTER = "apps/web/src/free-play/use-free-crossword.ts";
const TONES_IMPORTER = "packages/play/src/free-play/use-free-nonogram.ts";
const VARIANTS_IMPORTER = "packages/play/src/free-play/use-free-sudoku.ts";
const FREE_POOL_IMPORTER = "packages/play/src/free-play/use-free-termo.ts";
const COLORED_IMPORTER =
  "packages/play/src/free-play/use-free-colored-nonogram.ts";
const PLAY_IMPORTERS = [
  [VARIANTS_IMPORTER, "@miolos/games/sudoku-variants"],
  [TONES_IMPORTER, "@miolos/games/nonogram-colors"],
  [FREE_POOL_IMPORTER, "@miolos/games/termo-free"],
  [COLORED_IMPORTER, "@miolos/games/colored-nonogram"],
] as const;

const IO =
  /\bfetch\s*\(|\bsendBeacon\b|\b(?:EventSource|WebSocket|XMLHttpRequest)\b|\bserviceWorker\b|\b(?:localStorage|sessionStorage|indexedDB)\b|\bdocument\.cookie\b|["']use server["']|\bcaches\.|\bcookieStore\b|\bnavigator\.storage\b/;
const PORT_IO =
  /\.http\b|\.storage\b(?!\.onExternalChange)|\{[^{}]*\b(?:http|storage)\b[^{}]*\}\s*=\s*platform\(\)|\bhttp\.send\b|\bstorage\.open\b/;
const WALLED_SOURCE = /^packages\/(?:db\/src|games\/src\/termo-answers)\//;

function freePlayEntries(): readonly string[] {
  const found: string[] = [];
  for (const dir of [
    "apps/web/src/free-play",
    "apps/web/app/modo-livre",
    "packages/play/src/free-play",
  ]) {
    for (const entry of readdirSync(join(REPO_ROOT, dir), {
      recursive: true,
      withFileTypes: true,
    })) {
      if (entry.isFile() && /\.tsx?$/.test(entry.name)) {
        found.push(
          relative(REPO_ROOT, join(entry.parentPath, entry.name)).replaceAll(
            "\\",
            "/",
          ),
        );
      }
    }
  }
  if (found.length <= 10) {
    throw new Error(`the free-play walk found only ${String(found.length)}`);
  }
  return found.sort();
}

function union(closures: readonly ReadonlySet<string>[]): readonly string[] {
  return [...new Set(closures.flatMap((closure) => [...closure]))].sort();
}

const SETTINGS_STORE = "packages/play/src/settings/settings.ts";
const MINESWEEPER_STORE = "packages/play/src/free-play/minesweeper-store.ts";
const STORES = [SETTINGS_STORE, MINESWEEPER_STORE];

function sourceDoesIo(module: string, source: string): boolean {
  const code = withoutComments(source);
  const checked = STORES.includes(module)
    ? code.replaceAll(/\.storage\b/g, "")
    : code;
  return IO.test(checked) || PORT_IO.test(checked);
}

function doesIo(module: string): boolean {
  return sourceDoesIo(module, readFileSync(join(REPO_ROOT, module), "utf8"));
}

function asProbeWouldSpellIt(repoRelative: string): string {
  const path = relative(dirname(FREE_PLAY_PROBE), repoRelative).replaceAll(
    "\\",
    "/",
  );
  return path.startsWith(".") ? path : `./${path}`;
}

function specifiersWrittenBy(modules: readonly string[]): readonly string[] {
  const collected: string[] = [];
  for (const source of modules) {
    for (const specifier of valueSpecifiersOf(source)) {
      if (!specifier.startsWith(".")) {
        collected.push(specifier);
      } else if (source.startsWith("apps/web/")) {
        collected.push(asProbeWouldSpellIt(join(dirname(source), specifier)));
      } else if (source.startsWith("packages/play/")) {
        collected.push(
          join(dirname(source), specifier)
            .replaceAll("\\", "/")
            .replace("packages/play/src/", "@miolos/play/"),
        );
      }
    }
  }
  return [...new Set(collected)].sort();
}

async function wallVerdictOn(
  path: string,
  specifiers: readonly string[],
): Promise<readonly string[]> {
  const source = specifiers.map((s) => `import "${s}";`).join("\n") + "\n";
  return (await lintProbe(path, source))
    .filter(
      (message) =>
        message.ruleId !== null && WALL_RULES.includes(message.ruleId),
    )
    .map(
      (message) =>
        `${message.ruleId ?? "?"}: ${specifiers[message.line - 1] ?? "?"}`,
    );
}

const DAILY_LIFECYCLE = [
  "packages/play/src/termo/use-termo-play.ts",
  "apps/web/src/termo/termo-screen.tsx",
  "packages/play/src/termo/guess-client.ts",
  "apps/web/src/termo/termo-conclusion.tsx",
  "apps/web/src/crossword/use-crossword-play.ts",
  "apps/web/src/crossword/crossword-screen.tsx",
  "apps/web/src/queens/use-queens-play.ts",
  "apps/web/src/queens/queens-screen.tsx",
  "packages/play/src/minesweeper/daily-state.ts",
  "packages/play/src/minesweeper/daily-record.ts",
  "packages/play/src/minesweeper/use-minesweeper-play.ts",
  "apps/web/src/minesweeper/minesweeper-screen.tsx",
  "apps/web/src/minesweeper/minesweeper-conclusion.tsx",
  "apps/web/src/play/daily-screen.tsx",
  "packages/play/src/play/use-play-lifecycle.ts",
];

vi.setConfig({ testTimeout: 40_000 });

const entries = freePlayEntries();
const valueGraph = union(entries.map(valueClosureOf));

describe("free play's runtime graph reaches no I/O beyond the storage port of the settings and Campo Minado stores, and no walled source (T-WEB-S374)", () => {
  it("no module on it does network or storage I/O beyond those two stores' storage port, or lives in packages/db/src or packages/games/src/termo-answers", () => {
    expect({
      io: valueGraph.filter(doesIo),
      reachesStores: STORES.map((store) => valueGraph.includes(store)),
      walled: valueGraph.filter((m) => WALLED_SOURCE.test(m)),
      reachesChrome: valueGraph.includes("apps/web/src/play/screen-chrome.tsx"),
      reachesBinairo: valueGraph.includes(
        "packages/games/src/binairo/index.ts",
      ),
      reachesCrossword: valueGraph.includes(
        "packages/games/src/crossword/index.ts",
      ),
      reachesQueensEngine: valueGraph.includes(
        "packages/games/src/queens/index.ts",
      ),
      reachesFreePool: valueGraph.includes(
        "packages/games/src/termo-free/pool.generated.ts",
      ),
      dailyLifecycle: DAILY_LIFECYCLE.filter((module) =>
        valueGraph.includes(module),
      ),
      movedAway: DAILY_LIFECYCLE.filter(
        (module) => !existsSync(join(REPO_ROOT, module)),
      ),
      typeEdgeIsFollowedByClosureOnly: [
        union(entries.map(closureOf)).includes(
          "packages/play/src/play/play-record.ts",
        ),
        valueGraph.includes("packages/play/src/play/play-record.ts"),
      ],
      termoScreenIo: [...valueClosureOf("apps/web/src/termo/termo-screen.tsx")]
        .filter(doesIo)
        .sort(),
    }).toEqual({
      io: [],
      reachesStores: [true, true],
      walled: [],
      reachesChrome: true,
      reachesBinairo: true,
      reachesCrossword: true,
      reachesQueensEngine: true,
      reachesFreePool: true,
      dailyLifecycle: [],
      movedAway: [],
      typeEdgeIsFollowedByClosureOnly: [true, false],
      termoScreenIo: [
        "apps/web/src/push/subscribe.ts",
        "packages/play/src/api/client.ts",
        "packages/play/src/play/play-record.ts",
        "packages/play/src/session/bootstrap.ts",
        "packages/play/src/telemetry/client.ts",
      ],
    });
  });

  it("sees I/O through the platform's ports, and exempts the two stores for storage alone", () => {
    const catalog = "packages/play/src/free-play/catalog.ts";
    const network = 'void platform().http.send("/x");';
    const store = "platform().storage.open()?.length;";

    expect({
      network: sourceDoesIo(catalog, network),
      store: sourceDoesIo(catalog, store),
      destructured: sourceDoesIo(
        catalog,
        'const { http } = platform();\nvoid http.send("/x");',
      ),
      held: sourceDoesIo(
        catalog,
        'const held = platform();\nconst { http } = held;\nvoid http.send("/x");',
      ),
      renamed: sourceDoesIo(
        catalog,
        "const { lifecycle, storage: disk } = platform();\ndisk.open();",
      ),
      settingsNetwork: sourceDoesIo(SETTINGS_STORE, network),
      settingsStore: sourceDoesIo(SETTINGS_STORE, store),
      minesweeperNetwork: sourceDoesIo(MINESWEEPER_STORE, network),
      minesweeperStore: sourceDoesIo(MINESWEEPER_STORE, store),
      seed: sourceDoesIo(catalog, "platform().runtime.randomSeed();"),
    }).toEqual({
      network: true,
      store: true,
      destructured: true,
      held: true,
      renamed: true,
      settingsNetwork: true,
      settingsStore: false,
      minesweeperNetwork: true,
      minesweeperStore: false,
      seed: false,
    });
  });
});

describe("every specifier free play's runtime graph writes passes the real wall (T-WEB-S375)", () => {
  it("at a free-play path, through both wall rules, the crossword engine, the picture tones, the coloured engine, the Sudoku variant engine and the free Termo pool only at their own importers", async () => {
    const specifiers = specifiersWrittenBy(valueGraph);
    const playImporters = await Promise.all(
      PLAY_IMPORTERS.map(async ([importer, engine]) => {
        const written = [...valueSpecifiersOf(importer)];
        return {
          writesItsEngine: written.includes(engine),
          banned: await wallVerdictOn(importer, written),
        };
      }),
    );

    expect({
      banned: await wallVerdictOn(FREE_PLAY_PROBE, specifiers),
      bannedAtImporter: await wallVerdictOn(CROSSWORD_IMPORTER, specifiers),
      playImporters,
      reachesStylesheet: specifiers.includes("../play/screen.module.css"),
      reachesCore: specifiers.includes("@miolos/core"),
      doorsAreCaught: await wallVerdictOn(CROSSWORD_IMPORTER, [
        ...specifiers,
        "../termo/termo-screen",
        "@miolos/play/streak/streak-client",
        "daily_puzzles",
      ]),
    }).toEqual({
      banned: [
        "no-restricted-imports: @miolos/games/colored-nonogram",
        "no-restricted-imports: @miolos/games/crossword",
        "no-restricted-imports: @miolos/games/nonogram-colors",
        "no-restricted-imports: @miolos/games/sudoku-variants",
        "no-restricted-imports: @miolos/games/termo-free",
      ],
      bannedAtImporter: [
        "no-restricted-imports: @miolos/games/colored-nonogram",
        "no-restricted-imports: @miolos/games/nonogram-colors",
        "no-restricted-imports: @miolos/games/sudoku-variants",
        "no-restricted-imports: @miolos/games/termo-free",
      ],
      playImporters: PLAY_IMPORTERS.map(() => ({
        writesItsEngine: true,
        banned: [],
      })),
      reachesStylesheet: true,
      reachesCore: true,
      doorsAreCaught: [
        "no-restricted-imports: @miolos/games/colored-nonogram",
        "no-restricted-imports: @miolos/games/nonogram-colors",
        "no-restricted-imports: @miolos/games/sudoku-variants",
        "no-restricted-imports: @miolos/games/termo-free",
        "no-restricted-imports: ../termo/termo-screen",
        "no-restricted-imports: @miolos/play/streak/streak-client",
        "no-restricted-syntax: daily_puzzles",
      ],
    });
  });
});

describe("of every page and layout, only /modo-livre/cruzadinha reaches the crossword lexicon (T-WEB-S444)", () => {
  it("no daily route, archive route or shared layout pulls the lexicon", () => {
    expect(
      routesReaching("packages/games/src/crossword/lexicon.generated.ts"),
    ).toEqual(["apps/web/app/modo-livre/cruzadinha/page.tsx"]);
  });
});

describe("of every page and layout, only /modo-livre/nonogram reaches the picture tones (T-WEB-S906)", () => {
  it("no daily route, archive route or shared layout pulls the tones table", () => {
    expect(
      routesReaching("packages/games/src/nonogram-colors/tones.generated.ts"),
    ).toEqual(["apps/web/app/modo-livre/nonogram/page.tsx"]);
  });
});

describe("of every page and layout, only /modo-livre/sudoku reaches the Sudoku variants (T-WEB-S869)", () => {
  it("no daily route, archive route or shared layout pulls the variant engine or the board look", () => {
    expect([
      routesReaching("packages/games/src/sudoku-variants/index.ts"),
      routesReaching("apps/web/src/free-play/sudoku-layout.ts"),
      routesReaching("packages/play/src/free-play/sudoku-layout.ts"),
    ]).toEqual([
      ["apps/web/app/modo-livre/sudoku/page.tsx"],
      ["apps/web/app/modo-livre/sudoku/page.tsx"],
      ["apps/web/app/modo-livre/sudoku/page.tsx"],
    ]);
  });
});

describe("of every page and layout, only /modo-livre/termo reaches the free pool, none reaches the answer list, of the free-play pages only it reaches the dictionary, and the profanity forms reach no route the dictionary does not (T-WEB-S704)", () => {
  const ANSWERS = "packages/games/src/termo-answers/answers.generated.ts";
  const POOL = "packages/games/src/termo-free/pool.generated.ts";
  const DICTIONARY = "packages/games/src/termo/words.generated.ts";
  const PROFANITY = "packages/games/src/termo/profanity.generated.ts";

  it("walks files that exist", () => {
    for (const name of [
      ANSWERS,
      POOL,
      DICTIONARY,
      PROFANITY,
      "packages/games/src/termo-answers/index.ts",
      "packages/games/src/termo-free/index.ts",
    ]) {
      expect(existsSync(join(REPO_ROOT, name)), name).toBe(true);
    }
  });

  it("pins each Termo word list to the routes that may carry it", () => {
    expect({
      pool: routesReaching(POOL),
      answers: routesReaching(ANSWERS),
      dictionaryInFreePlay: routesReaching(DICTIONARY).filter((route) =>
        route.startsWith("apps/web/app/modo-livre/"),
      ),
      profanity: routesReaching(PROFANITY),
    }).toEqual({
      pool: ["apps/web/app/modo-livre/termo/page.tsx"],
      answers: [],
      dictionaryInFreePlay: ["apps/web/app/modo-livre/termo/page.tsx"],
      profanity: routesReaching(DICTIONARY),
    });
  });
});

describe("resolveSpecifier lands on source or refuses (T-WEB-S377)", () => {
  it("follows the node_modules symlink, throws on a code extension, skips CSS", () => {
    const from = "packages/play/src/free-play/catalog.ts";

    expect(
      resolveSpecifier(from, "../../node_modules/@miolos/games/src/termo"),
    ).toBe("packages/games/src/termo/index.ts");
    expect(() => resolveSpecifier(from, "../play/sync.js")).toThrow(
      "../play/sync.js",
    );
    expect(resolveSpecifier(from, "./x.module.css")).toBeNull();
  });
});

describe("apps/web source is TypeScript (T-WEB-S378)", () => {
  it("no JavaScript file under app/ or src/ escapes the typechecker and the graph proof", () => {
    expect(webSources().filter((path) => /\.[cm]?jsx?$/.test(path))).toEqual(
      [],
    );
  });
});
