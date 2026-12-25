import { readdirSync, readFileSync } from "node:fs";
import { join, relative } from "node:path";

import { describe, expect, it, vi } from "vitest";

import { sourceDoesIo } from "./free-play-io";
import { REPO_ROOT, valueClosureOf, valueSpecifiersOf } from "./module-graph";

vi.setConfig({ testTimeout: 40_000 });

// Native storage and network modules that write none of the names the source scan reads.
const BANNED =
  /^(?:expo-sqlite|expo-file-system|expo-secure-store)(?:\/|$)|^expo\/fetch$/;

const entries = [
  "apps/mobile/src/free-play",
  "apps/mobile/src/app/modo-livre",
].flatMap((dir) =>
  readdirSync(join(REPO_ROOT, dir), { recursive: true, withFileTypes: true })
    .filter((entry) => entry.isFile() && /\.tsx?$/.test(entry.name))
    .map((entry) =>
      relative(REPO_ROOT, join(entry.parentPath, entry.name)).replaceAll(
        "\\",
        "/",
      ),
    ),
);

const graph = [
  ...new Set(entries.flatMap((entry) => [...valueClosureOf(entry)])),
].sort();

const bannedIn = (module: string) =>
  valueSpecifiersOf(module).filter((specifier) => BANNED.test(specifier));

const WORDLESS = [
  "index",
  "modo-livre/index",
  "binairo",
  "campo-minado",
  "cruzadinha",
  "nonogram",
  "rainhas",
  "sudoku",
];

describe("native free play's runtime graph does no network or storage I/O beyond the storage port of the settings and the best times (T-WEB-S1540)", () => {
  it("no module on it does I/O or imports a native storage or fetch module", () => {
    expect({
      io: graph.filter((module) =>
        sourceDoesIo(module, readFileSync(join(REPO_ROOT, module), "utf8")),
      ),
      banned: graph.flatMap(bannedIn),
      walked: [
        "apps/mobile/src/binairo/binairo-board.tsx",
        "apps/mobile/src/crossword/crossword-board.tsx",
        "apps/mobile/src/minesweeper/minefield.tsx",
        "apps/mobile/src/nonogram/picture-board.tsx",
        "apps/mobile/src/queens/queens-board.tsx",
        "apps/mobile/src/settings/settings-sheet.tsx",
        "apps/mobile/src/sudoku/sudoku-board.tsx",
        "apps/mobile/src/termo/termo-board.tsx",
        "packages/games/src/binairo/index.ts",
        "packages/games/src/queens/index.ts",
        "packages/play/src/colored-nonogram/use-free-colored-nonogram-board.ts",
        "packages/play/src/free-play/use-free-minesweeper.ts",
        "packages/play/src/free-play/use-free-nonogram-board.ts",
        "packages/play/src/free-play/use-free-sudoku-board.ts",
        "packages/play/src/free-play/use-termo-variant.ts",
        "packages/play/src/settings/settings.ts",
        "packages/play/src/sudoku/hint.ts",
      ].filter((module) => !graph.includes(module)),
    }).toEqual({ io: [], banned: [], walked: [] });
  });

  it("keeps the lexicon off the hub, the dailies and the index (T-WEB-S1902)", () => {
    const reaches = (route: string) =>
      valueClosureOf(`apps/mobile/src/app/${route}.tsx`).has(
        "packages/games/src/crossword/lexicon.generated.ts",
      );
    expect(
      [...WORDLESS, "termo", "modo-livre/cruzadinha"].filter(reaches),
    ).toEqual(["modo-livre/cruzadinha"]);
  });

  it("gives Termo's guess list to its two routes, its free pool to free play alone, and the answers to none (T-WEB-S2012)", () => {
    const reaches = (route: string) => {
      const closure = valueClosureOf(`apps/mobile/src/app/${route}.tsx`);
      return [
        "packages/games/src/termo/words.generated.ts",
        "packages/games/src/termo-free/pool.generated.ts",
      ].map((module) => closure.has(module));
    };
    expect([...WORDLESS, "termo", "modo-livre/termo"].map(reaches)).toEqual([
      ...WORDLESS.map(() => [false, false]),
      [true, false],
      [true, true],
    ]);

    const app = "apps/mobile/src/app";
    const answers = readdirSync(join(REPO_ROOT, app), { recursive: true })
      .map(String)
      .filter((file) => /\.tsx?$/.test(file))
      .flatMap((file) => [...valueClosureOf(`${app}/${file}`)])
      .filter((module) =>
        module.startsWith("packages/games/src/termo-answers/"),
      );
    expect(answers).toEqual([]);
  });

  it("keeps every generator, word list and answer off Hoje (T-WEB-S2142)", () => {
    const hoje = [...valueClosureOf("apps/mobile/src/app/index.tsx")];
    expect(hoje).toContain("apps/mobile/src/hub/hub-board.tsx");
    expect(hoje).toContain("packages/play/src/hub/thumbnails.ts");
    expect(
      hoje.filter((module) =>
        /generat|words|lexicon|termo-answers|termo-free|off-thread/.test(
          module,
        ),
      ),
    ).toEqual([]);
  });

  it("sees each banned specifier", () => {
    expect(bannedIn("apps/mobile/src/platform/storage.ts")).toEqual([
      "expo-sqlite/kv-store",
    ]);
    for (const specifier of [
      "expo-sqlite",
      "expo-sqlite/kv-store",
      "expo-file-system",
      "expo-file-system/legacy",
      "expo-secure-store",
      "expo/fetch",
    ]) {
      expect(BANNED.test(specifier), specifier).toBe(true);
    }
    expect(BANNED.test("expo-haptics")).toBe(false);
  });
});
