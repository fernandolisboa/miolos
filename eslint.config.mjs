import { builtinModules } from "node:module";

import js from "@eslint/js";
import nextCoreWebVitals from "eslint-config-next/core-web-vitals";
import prettier from "eslint-config-prettier";
import globals from "globals";
import tseslint from "typescript-eslint";

const appGlobs = ["apps/web/**/*.{ts,tsx}", "apps/api/**/*.{ts,tsx}"];

const webWallExtensions = "{ts,tsx,mts,cts,js,jsx,mjs,cjs}";

const symlinkSpelling = (pkg) => [
  `**/node_modules/@miolos/${pkg}/src`,
  `**/node_modules/@miolos/${pkg}/src/*`,
  `**/node_modules/@miolos/${pkg}/src/**`,
];

const importSource =
  ":matches(ImportDeclaration, ExportAllDeclaration, ExportNamedDeclaration, ImportExpression) > Literal.source";

const webNormalForm = {
  selector: `${importSource}[value=/(^|\\/)(?!\\.\\.\\/)[^\\/]+\\/\\.\\.?(\\/|$)|\\/\\.(\\/|$)|\\/\\/|[?#]/]`,
  message:
    "apps/web, apps/mobile and packages/play write an import specifier in normal form: no `.` or empty segment, `..` only as a leading run, and no `?query` or `#fragment`. Every wall ban matches the specifier string, and `../x/../play/sync`, `../play//sync` or `../play/sync?x` walks past a ban written against `**/play/sync` (ADR-0078).",
};

const webCodeExtension = {
  selector: `${importSource}[value=/^\\.\\.?\\/.*\\.[cm]?[jt]sx?$/]`,
  message:
    "apps/web and packages/play write a relative source specifier without its code extension: `../play/sync.ts` walks past a ban written against `**/play/sync` (ADR-0078).",
};

const webDynamicDbImport = {
  selector:
    "ImportExpression > Literal[value=/^@miolos\\/db\\/(publishing|user|testing)(\\/|$)/]",
  message:
    "apps/web is client-serving: dynamic import of the server-internal @miolos/db subpaths is banned (ADR-0024, ADR-0026).",
};

const webDynamicPackageSource = {
  selector:
    "ImportExpression > Literal[value=/(packages|@miolos)\\/(db|core|games|play)\\/src(\\/|$)/]",
  message:
    "apps/web is client-serving: dynamic import of a relative path into packages/db/src, packages/core/src, packages/games/src or packages/play/src is banned — it evades the deep-path import restrictions (ADR-0024, ADR-0026, ADR-0033, ADR-0167).",
};

const webDynamicCrosswordImport = {
  selector:
    "ImportExpression > Literal[value=/^@miolos\\/games\\/crossword(\\/|$)/i]",
  message:
    'apps/web never imports @miolos/games/crossword dynamically: `no-restricted-imports` never sees `import("@miolos/games/crossword")`, and a lazy chunk escapes the bundle-check route attribution (ADR-0088).',
};

const webDynamicTermoAnswersImport = {
  selector:
    "ImportExpression > Literal[value=/^@miolos\\/games\\/termo-answers(\\/|$)/i]",
  message:
    "apps/web never imports the Termo answer list, dynamically either: no client chunk may carry it (ADR-0045 decision 5, ADR-0114).",
};

const webDynamicNonogramColorsImport = {
  selector:
    "ImportExpression > Literal[value=/^@miolos\\/games\\/nonogram-colors(\\/|$)/i]",
  message:
    "apps/web never imports the Nonogram tones table dynamically: it ships on /modo-livre/nonogram alone (ADR-0121).",
};

const webDynamicSudokuVariantsImport = {
  selector:
    "ImportExpression > Literal[value=/^@miolos\\/games\\/sudoku-variants(\\/|$)/i]",
  message:
    "apps/web never imports the Sudoku variant engine dynamically: it ships on /modo-livre/sudoku alone, statically (ADR-0131).",
};

const webDynamicTermoFreeImport = {
  selector:
    "ImportExpression > Literal[value=/^@miolos\\/games\\/termo-free(\\/|$)/i]",
  message:
    "apps/web never imports free Termo's word pool dynamically: it ships on /modo-livre/termo alone, statically (ADR-0114).",
};

const webDynamicColoredNonogramImport = {
  selector:
    "ImportExpression > Literal[value=/^@miolos\\/games\\/colored-nonogram(\\/|$)/i]",
  message:
    "apps/web never imports the coloured Nonogram engine dynamically: it is imported statically inside the Cores chunk, which /modo-livre/nonogram alone loads (ADR-0132).",
};

const webComputedDynamicImport = {
  selector: 'ImportExpression[source.type!="Literal"]',
  message:
    "apps/web is client-serving: a computed dynamic import() specifier is banned — it evades the @miolos/db import restrictions (ADR-0024, ADR-0026).",
};

const webRequireCall = {
  selector: "CallExpression[callee.name='require']",
  message:
    "client-serving ESM: require() is banned — it evades the @miolos/db import restrictions (ADR-0024, ADR-0026).",
};

const replayCapableClientGroups = [
  {
    group: [
      "posthog-js",
      "posthog-js/*",
      "posthog-js-lite",
      "posthog-js-lite/*",
      "@posthog/*",
      "rrweb",
      "rrweb/*",
      "@rrweb/*",
    ],
    message:
      "no session replay, and no client PostHog SDK: telemetry is five server-anchored events over a hand-rolled capture in apps/api, so the ceiling and the published no-replay promise hold by construction (CLAUDE.md invariants, ADR-0069 decision 1, /privacidade's own copy).",
  },
];

const crosswordEngineGroup = {
  group: ["@miolos/games/crossword", "@miolos/games/crossword/*"],
  message:
    "@miolos/games/crossword carries the whole lexicon: only packages/play/src/free-play/use-free-crossword.ts imports it, statically, so the lexicon ships on /modo-livre/cruzadinha alone (ADR-0088).",
};

const nonogramColorsGroup = {
  group: ["@miolos/games/nonogram-colors", "@miolos/games/nonogram-colors/*"],
  message:
    "@miolos/games/nonogram-colors carries every motif's tones: only packages/play/src/free-play/use-free-nonogram.ts imports it, so the table ships on /modo-livre/nonogram alone and a daily gets its tones from its own completed /day claim (ADR-0121, ADR-0004). Tests may import it.",
};

const sudokuVariantsGroup = {
  group: ["@miolos/games/sudoku-variants", "@miolos/games/sudoku-variants/*"],
  message:
    "@miolos/games/sudoku-variants is free play's variant engine: only use-free-sudoku.ts and generate-sudoku.ts of packages/play/src/free-play import it, so the daily Sudoku never ships it (ADR-0131). Tests may import it.",
};

const termoFreeGroup = {
  group: ["@miolos/games/termo-free", "@miolos/games/termo-free/*"],
  message:
    "@miolos/games/termo-free is free Termo's word pool: only packages/play/src/free-play/use-free-termo.ts imports it, so no daily route ships it (ADR-0114). Tests may import it.",
};

const coloredNonogramGroup = {
  group: ["@miolos/games/colored-nonogram", "@miolos/games/colored-nonogram/*"],
  message:
    "@miolos/games/colored-nonogram reaches every motif's tones: only the colored-nonogram folders of apps/web and packages/play and packages/play/src/free-play/use-free-colored-nonogram.ts import it, inside the Cores chunk /modo-livre/nonogram alone loads (ADR-0132, ADR-0121). Tests may import it.",
};

const coloredNonogramModulesGroup = {
  group: [
    "**/colored-nonogram/*",
    "**/free-play/colored-nonogram-*",
    "**/use-free-colored-nonogram",
  ],
  message:
    "The Cores modules load only inside the lazy chunk /modo-livre/nonogram fetches: only apps/web/src/free-play/**, apps/web/src/colored-nonogram/** and, in packages/play, their own folder and free-play hook import them (ADR-0132).",
};

const webWallImportPatterns = [
  {
    group: [
      "@miolos/db/publishing",
      "@miolos/db/publishing/*",
      "@miolos/db/user",
      "@miolos/db/user/*",
      "@miolos/db/testing",
      "@miolos/db/testing/*",
    ],
    message:
      "apps/web is client-serving: import the wall-safe root entry `@miolos/db` only. `/publishing` carries the raw tables, the buffer writers and the solution-bearing reader; `/user` carries the completion and hint-grant writers, which belong to apps/api; `/testing` hands out a full-schema client (ADR-0024, ADR-0026).",
  },
  {
    group: [
      "**/packages/db/src",
      "**/packages/db/src/*",
      "**/packages/db/src/**",
      ...symlinkSpelling("db"),
    ],
    message:
      "apps/web is client-serving: reach the db through the `@miolos/db` package entry, never by relative path into packages/db/src — the deep path hands out every server-internal table (ADR-0024, ADR-0026).",
  },
  {
    group: [
      "**/packages/core/src",
      "**/packages/core/src/*",
      "**/packages/core/src/**",
      ...symlinkSpelling("core"),
    ],
    message:
      "apps/web is client-serving: reach the contracts through the `@miolos/core` package entry, never by relative path into packages/core/src — the deep path reaches the SERVER-ONLY daily-content schemas, whose module is retained in the browser chunk of every route the moment anything names it (commit d5bb543, ADR-0024/ADR-0033).",
  },
  {
    group: [
      "**/packages/games/src",
      "**/packages/games/src/*",
      "**/packages/games/src/**",
      ...symlinkSpelling("games"),
    ],
    message:
      "apps/web reaches the engines through `@miolos/games` or `@miolos/games/<game>`, never by relative path into packages/games/src — every ban on a game is written against the package specifier, and for Termo the deep path walks past all of them and ships the whole answer list (ADR-0005, ADR-0015, ADR-0047, ADR-0078).",
  },
  {
    group: [
      "**/packages/play/src",
      "**/packages/play/src/*",
      "**/packages/play/src/**",
      ...symlinkSpelling("play"),
    ],
    message:
      "apps/web reaches the shared play logic through `@miolos/play/<path>`, never by relative path into packages/play/src: one spelling per module, so the bans and the graph proofs read it one way (ADR-0167).",
  },
  crosswordEngineGroup,

  ...replayCapableClientGroups,
];

const termoAnswersGroup = {
  group: ["@miolos/games/termo-answers", "@miolos/games/termo-answers/*"],
  message:
    "apps/web source never imports the Termo answer list: no client chunk may carry it, and a daily answer reaches the board from the server only once the board closes (ADR-0045 decision 5, ADR-0114). Tests may import it.",
};

const webClientImportPatterns = [
  ...webWallImportPatterns,
  termoAnswersGroup,
  nonogramColorsGroup,
  sudokuVariantsGroup,
  termoFreeGroup,
  coloredNonogramGroup,
];

const webWallImportPaths = [
  {
    name: "@miolos/db",

    importNames: ["sql", "eq", "users", "sessions"],
    message:
      "apps/web must not build queries or touch the identity tables: read the daily through `getTodayDaily`. Raw SQL via the re-exported `sql` bypasses the published-predicate wall (ADR-0024 amendment), and every `users`/`sessions` read belongs to apps/api (ADR-0007/0014).",
  },
  {
    name: "@miolos/core",

    importNames: [
      "binairoDailyContentSchema",
      "crosswordDailyContentSchema",
      "DailyProjectionUnsupportedError",
      "minesweeperDailyContentSchema",
      "nonogramDailyContentSchema",
      "queensDailyContentSchema",
      "stripDailyContent",
      "sudokuDailyContentSchema",
      "termoDailyContentSchema",
    ],
    message:
      "these are the SERVER-ONLY daily-content schemas (packages/core/src/contracts/daily-content.ts). apps/web receives the wall's already-stripped projection and must never name the content shape: one value import re-ships the withheld object's shape in every route's client chunk (commit d5bb543, ADR-0024/ADR-0033).",
  },
];

const webTableNameLiteral = {
  selector: "Literal[value=/\\b(daily_puzzles|remote_config)\\b/]",
  message:
    "apps/web must not name the buffer tables: raw SQL through @miolos/db's re-exported `sql` / `.execute()` bypasses the published-predicate wall (ADR-0024 amendment, named #18 duty).",
};

const webTableNameTemplate = {
  selector: "TemplateElement[value.raw=/\\b(daily_puzzles|remote_config)\\b/]",
  message:
    "apps/web must not name the buffer tables: raw SQL through @miolos/db's re-exported `sql` / `.execute()` bypasses the published-predicate wall (ADR-0024 amendment, named #18 duty).",
};

const sharedTermoModules = [
  "key-rows",
  "row-view",
  "state",
  "types",
  "use-termo-board",
];

const freePlayTermoModules = [
  ...sharedTermoModules,
  "board",
  "keyboard",
  "play-view",
  "termo-board.module.css",
];

const mobileFreePlayTermoModules = [
  ...sharedTermoModules,
  "layout",
  "termo-board",
  "termo-frame",
  "termo-keyboard",
  "termo-view",
  "termo-well",
  "use-termo-haptics",
];

const freeTermoMessage =
  "free Termo reuses only the Termo engine and the board, keyboard, key rows, row names, view, state and board hook; the daily Termo modules judge on the server and record the day (ADR-0046, ADR-0114).";

const termoModulesGroup = (allowed) => ({
  group: ["**/termo/**", ...allowed.map((name) => `!**/termo/${name}`)],
  message: freeTermoMessage,
});

const freePlayBansWith = (termoModules) => [
  {
    group: [
      "**/play/sync",
      "**/play/play-record",
      "**/play/use-play-lifecycle",
      "**/play/day-state",
      "**/play/use-record-snapshot",
      "**/play/conclusion-view",
      "**/play/conclusion-chrome",
      "**/play/conclusion-day",
      "**/play/stamp-face",
      "**/play/remote-conclusion-view",

      "**/play/conclusion-lazy",

      "**/play/share-text",

      "**/play/share-button",
      "**/play/daily-route",
      "**/play/daily-screen",
      "**/session/bootstrap",
      "**/components/session-bootstrap",
      "**/binairo/use-binairo-play",
      "**/sudoku/use-sudoku-play",
      "**/nonogram/use-nonogram-play",
      "**/binairo/binairo-screen",
      "**/sudoku/sudoku-screen",
      "**/nonogram/nonogram-screen",

      "**/nonogram/nonogram-conclusion",
      "**/nonogram/day-picture",
      "**/crossword/use-crossword-play",
      "**/crossword/crossword-screen",
      "**/queens/use-queens-play",
      "**/queens/queens-screen",
      "**/minesweeper/daily-state",
      "**/minesweeper/daily-record",
      "**/minesweeper/use-minesweeper-play",
      "**/minesweeper/minesweeper-screen",
      "**/minesweeper/minesweeper-conclusion",

      "**/app/page",
      "**/app/hub-day-state",
    ],
    message:
      "free play records nothing and fetches nothing: the sync/record/lifecycle/session modules — and the daily hooks, screen roots, the daily route envelope, hub page and hub islands that reach them one hop in — are banned from free play (ADR-0011, ADR-0008 rule 5, ADR-0046).",
  },
  {
    group: [
      "@miolos/db",
      "@miolos/db/*",
      "**/node_modules/@miolos/db",
      "**/node_modules/@miolos/db/**",
    ],
    message:
      "free play is generated on the client and reads no database at all — not even the wall-safe root entry (ADR-0011, ADR-0046).",
  },
  termoModulesGroup(termoModules),
  {
    regex: "^(?!@miolos/games/termo/?$)(.*/)?termo/?$",
    message: freeTermoMessage,
  },
  {
    group: ["**/streak", "**/streak/**", "**/hub-streak"],
    message:
      "free play never touches the streak: the streak client, hook and hub island are banned from free play (ADR-0008 rule 5, ADR-0046, ADR-0048).",
  },
  {
    group: ["**/attach", "**/attach/**", "**/hub-attach"],
    message:
      "free play never touches identity or the attach flow: the attach client, hook and hub island are banned from free play (ADR-0011, ADR-0046, ADR-0050).",
  },
  {
    group: ["**/account", "**/account/**"],
    message:
      "free play never touches identity: the account's calls, its deletion included, are banned from free play (ADR-0011, ADR-0046, ADR-0196).",
  },
  {
    group: ["**/onboarding", "**/onboarding/**", "**/hub-onboarding"],
    message:
      "free play never touches identity or the first-visit introduction: the onboarding client, hook and hub island are banned from free play (ADR-0011, ADR-0046, ADR-0061).",
  },
  {
    group: [
      "**/stats",
      "**/stats/**",
      "**/app/estatisticas/**",
      "**/play/conclusion-stats",
    ],
    message:
      "free play never touches the statistics: the stats client, hooks, the /estatisticas screen and the conclusion's statistics block are banned from free play (ADR-0008 rule 5, ADR-0046, ADR-0051).",
  },
  {
    group: ["**/archive", "**/archive/**", "**/app/arquivo/**"],
    message:
      "free play records nothing and reads no archive: the archive's screens, its late-result panel and the /arquivo routes are banned from free play (ADR-0008 rule 5, ADR-0046, ADR-0053).",
  },
  {
    group: ["**/medals", "**/medals/**"],
    message:
      "free play never touches the medals: the medals client and hook are banned from free play (ADR-0008 rule 5, ADR-0046, ADR-0052).",
  },
  {
    group: ["**/push", "**/push/**", "**/play/push-prompt-card"],
    message:
      "free play never touches identity or the push opt-in: the push client, hook and prompt card are banned from free play (ADR-0011, ADR-0046, ADR-0064).",
  },
  {
    group: ["**/day", "**/day/**"],
    message:
      "free play never touches the day: the day client and the day-truth store are banned from free play (ADR-0008 rule 5, ADR-0046, ADR-0060).",
  },
  {
    group: ["**/telemetry", "**/telemetry/**"],
    message:
      "free play fires no telemetry: the puzzle_started relay client is banned from free play (ADR-0008 rule 5, ADR-0046, ADR-0069).",
  },
  {
    group: ["**/api", "**/api/**"],
    message:
      "free play fetches nothing and mints no session: the shared authenticated mount fetch and the shared API client are banned from free play (ADR-0011, ADR-0046, ADR-0048).",
  },
];

const freePlayBannedModuleGroups = freePlayBansWith(freePlayTermoModules);

const freePlayTermoModulePattern = freePlayTermoModules
  .map((name) => name.replaceAll(".", "\\."))
  .join("|");

const freePlayDynamicBannedModule = {
  selector: `ImportExpression > Literal[value=/(play\\/(sync|play-record|use-play-lifecycle|day-state|use-record-snapshot|conclusion-view|conclusion-chrome|conclusion-day|stamp-face|remote-conclusion-view|conclusion-lazy|conclusion-stats|share-text|share-button|push-prompt-card|daily-route|daily-screen)|(?<!^@miolos\\/games)(^|\\/)termo(\\/(?!(${freePlayTermoModulePattern})$)|$)|session\\/bootstrap|components\\/session-bootstrap|binairo\\/(use-binairo-play|binairo-screen)|sudoku\\/(use-sudoku-play|sudoku-screen)|nonogram\\/(use-nonogram-play|nonogram-screen|nonogram-conclusion|day-picture)|crossword\\/(use-crossword-play|crossword-screen)|queens\\/(use-queens-play|queens-screen)|minesweeper\\/(daily-state|daily-record|use-minesweeper-play|minesweeper-screen|minesweeper-conclusion)|streak(\\/|$)|hub-streak|attach(\\/|$)|hub-attach|\\/account(\\/|$)|onboarding(\\/|$)|hub-onboarding|\\/push(\\/|$)|stats(\\/|$)|medals(\\/|$)|\\/day(\\/|$)|\\/telemetry(\\/|$)|\\/api(\\/|$)|estatisticas|archive(\\/|$)|arquivo|app\\/page$|app\\/hub-day-state|(^|\\/)@miolos\\/db(\\/|$))/i]`,
  message:
    "free play records nothing, fetches nothing, fires no telemetry, never touches the daily Termo, the streak, the day, the statistics, the medals, the account, the attach flow, the onboarding flow or the push opt-in: dynamic import of the banned modules is banned too (ADR-0011, ADR-0008 rule 5, ADR-0046, ADR-0048, ADR-0050, ADR-0051, ADR-0052, ADR-0060, ADR-0061, ADR-0064, ADR-0069).",
};

const playEngines = [
  "binairo",
  "sudoku",
  "nonogram",
  "minesweeper",
  "queens",
  "termo",
];

const playWallImportPatterns = (engines = playEngines) => [
  {
    regex: `^(?!\\.\\.?/(?!\\.\\./|node_modules/)|(?:react|zod|@miolos/core|@miolos/games(?:/(?:${engines.join("|")}))?)$)`,
    message: `packages/play runs in a browser and in React Native: it imports its own src by relative path, react, zod, @miolos/core, @miolos/games and its ${engines.join(", ")} subpaths, and nothing else (ADR-0167). What a platform provides comes through src/platform.ts.`,
  },
];

const walledPlayEngine = (engine, files, modulePatterns) => ({
  files,
  rules: {
    "no-restricted-imports": [
      "error",
      {
        patterns: [
          ...playWallImportPatterns([...playEngines, engine]),
          ...freePlayBannedModuleGroups,
          ...modulePatterns,
        ],
        paths: webWallImportPaths,
      },
    ],
  },
});

const RUNTIME_GLOBALS = [
  "setTimeout",
  "clearTimeout",
  "setInterval",
  "clearInterval",
  "requestAnimationFrame",
  "cancelAnimationFrame",
  "performance",
  "console",
];

const platformGlobals = [
  "globalThis",
  ...Object.keys({ ...globals.browser, ...globals.node }).filter(
    (name) => !(name in globals.builtin) && !RUNTIME_GLOBALS.includes(name),
  ),
];

const ogBannedGameGroups = [
  {
    group: ["@miolos/games", "@miolos/games/*"],
    message:
      "an OG card draws no puzzle content: @miolos/games is banned from the card and the image routes — `solveNonogram(clues)` recovers the Nonogram picture from the published clues, and refusing to draw it is the product decision ADR-0033 decision 2 records (ADR-0054 decision 8).",
  },
];

const ogDynamicGamesImport = {
  selector: "ImportExpression > Literal[value=/^@miolos\\/games(\\/|$)/i]",
  message:
    'an OG card draws no puzzle content, dynamically either: `no-restricted-imports` never sees `import("@miolos/games/nonogram")`, and one dynamic import is all `solveNonogram` needs (ADR-0033 decision 2, ADR-0054 decision 8).',
};

const mobileBannedImportPatterns = [
  {
    group: ["@miolos/db", "@miolos/db/*", "@miolos/games/termo-answers"],
    message:
      "apps/mobile ships to a phone: no database code, and never the Termo answer list (ADR-0004, ADR-0045 decision 5).",
  },
  {
    group: [
      "**/packages/*/src",
      "**/packages/*/src/**",
      "**/node_modules/@miolos/*/src/**",
    ],
    message:
      "apps/mobile reaches a package through its entry, never by path into its source: every ban is written against the package specifier.",
  },
  {
    group: ["posthog-react-native", "posthog-react-native/*"],
    message:
      "no session replay, and no client PostHog SDK (CLAUDE.md invariants, ADR-0069 decision 1).",
  },
  ...replayCapableClientGroups,
];

const sessionTokenGroup = {
  group: ["expo-secure-store", "expo-secure-store/*"],
  message:
    "only apps/mobile/src/platform/session.ts reads or writes the session token: it decides when an account may be minted, and no other module may see it.",
};

const mobileImportPaths = [
  ...webWallImportPaths.filter(({ name }) => name === "@miolos/core"),
  {
    name: "react-native",
    importNames: ["Text"],
    message:
      "apps/mobile draws text with Text, BoardText or AnimatedBoardText of src/ui/text.tsx, which hold the text-size policy (ADR-0202).",
  },
];

const mobileAnimatedText = {
  selector: "JSXMemberExpression[object.name='Animated'][property.name='Text']",
  message:
    "apps/mobile draws animated text with AnimatedBoardText of src/ui/text.tsx (ADR-0202).",
};

const mobileFreePlayPorts = {
  group: [
    "**/platform",
    "**/platform/**",
    "expo-sqlite*",
    "expo-file-system*",
    "**/expo/fetch",
  ],
  message:
    "the app's free play records nothing and fetches nothing: storage and network stay behind the platform, which free play does not reach (ADR-0046, ADR-0078).",
};

const mobileFreePlayDaily = {
  group: [
    "**/daily",
    "**/daily/**",
    "**/*-daily",
    "**/conclusion",
    "**/conclusion/**",
  ],
  message:
    "the app's free play never reaches a daily puzzle, its cache or its screens (ADR-0008 rule 5, ADR-0046).",
};

const mobileDynamicImport = {
  selector: "ImportExpression, CallExpression[callee.name='require']",
  message:
    "apps/mobile imports statically: a dynamic import or require walks past every ban on a specifier.",
};

const mobileColorLiterals = [
  "Literal[value=/^(#[0-9a-f]{3,8}$|(rgb|hsl)a?\\()/i]",
  "TemplateElement[value.raw=/(#[0-9a-f]{3,8}\\b|(rgb|hsl)a?\\()/i]",
  ...["", ".consequent", ".alternate"].flatMap((branch) => {
    const child = branch === "" ? "> " : "> ConditionalExpression > ";
    const literal = `${child}Literal${branch}[value!=/^(none|transparent)$/]`;
    return [
      `Property[key.name=/colou?r$/i] ${literal}`,
      `JSXAttribute[name.name=/(colou?r|fill|stroke)$/i] ${literal}`,
      `JSXAttribute[name.name=/(colou?r|fill|stroke)$/i] > JSXExpressionContainer ${literal}`,
    ];
  }),
].map((selector) => ({
  selector,
  message: "Colours come from @miolos/ui/tokens through useTheme.",
}));

const reactHooks = nextCoreWebVitals.find(
  (config) => config.plugins?.["react-hooks"],
).plugins["react-hooks"];

const nextConfigs = nextCoreWebVitals.map((config) =>
  config.ignores && !config.rules && !config.plugins
    ? config
    : { ...config, files: appGlobs },
);

const nextReactConfig = nextCoreWebVitals.find(
  (config) => config.plugins?.["react-hooks"],
);

const reactHooksRules = Object.fromEntries(
  Object.entries(nextReactConfig.rules).filter(([name]) =>
    name.startsWith("react-hooks/"),
  ),
);

export default tseslint.config(
  {
    ignores: [
      "**/node_modules/**",
      "**/.next/**",
      "**/.turbo/**",
      "**/coverage/**",
      "**/next-env.d.ts",
      "**/.expo/**",
      "apps/mobile/android/**",
      "apps/mobile/ios/**",
      "docs/**",
      "content/**",
      ".claude/**",
      "pnpm-lock.yaml",
    ],
  },
  js.configs.recommended,
  {
    files: ["**/*.{ts,tsx,mts,cts}"],
    extends: [...tseslint.configs.recommendedTypeChecked],
    languageOptions: {
      parserOptions: {
        projectService: {
          allowDefaultProject: [
            "vitest.shared.ts",
            "packages/db/vitest.config.ts",
            "packages/core/vitest.config.ts",
            "packages/play/vitest.config.ts",
            "packages/ui/vitest.config.ts",
            "apps/api/vitest.config.ts",
          ],
        },
        tsconfigRootDir: import.meta.dirname,
      },
    },
  },
  {
    files: ["**/*.mjs"],
    extends: [tseslint.configs.disableTypeChecked],
    languageOptions: {
      globals: globals.node,
    },
  },
  ...nextConfigs,
  {
    files: ["packages/play/src/**/*.ts"],
    plugins: { "react-hooks": nextReactConfig.plugins["react-hooks"] },
    rules: reactHooksRules,
  },
  {
    files: appGlobs,
    settings: {
      next: {
        rootDir: ["apps/web", "apps/api"],
      },

      react: {
        version: "19",
      },
    },
  },
  {
    files: ["apps/web/**/*.{js,jsx,mjs,cjs}", "apps/api/**/*.{js,jsx,mjs,cjs}"],
    languageOptions: {
      parserOptions: {
        ecmaFeatures: { jsx: true },
      },
    },
  },
  {
    files: ["apps/mobile/.maestro/*.js"],
    languageOptions: {
      globals: {
        http: "readonly",
        json: "readonly",
        output: "writable",
        ESTADO: "readonly",
      },
    },
  },
  {
    files: ["apps/web/public/sw.js"],
    languageOptions: {
      globals: globals.serviceworker,
    },
  },
  {
    files: [
      "apps/api/**/*.{ts,tsx,mts,cts,js,jsx,mjs,cjs}",
      "packages/**/*.{ts,tsx,mts,cts,js,jsx,mjs,cjs}",
    ],
    rules: {
      "no-restricted-imports": [
        "error",
        { patterns: replayCapableClientGroups },
      ],
    },
  },
  {
    files: [`apps/mobile/**/*.${webWallExtensions}`],
    ignores: ["apps/mobile/{scripts,test}/**"],
    plugins: { "react-hooks": reactHooks },
    rules: {
      ...reactHooks.configs.recommended.rules,
      "no-restricted-imports": [
        "error",
        {
          patterns: [...mobileBannedImportPatterns, sessionTokenGroup],
          paths: mobileImportPaths,
        },
      ],
      "no-restricted-syntax": [
        "error",
        mobileDynamicImport,
        mobileAnimatedText,
        webNormalForm,
        ...mobileColorLiterals,
      ],
    },
  },
  {
    files: ["apps/mobile/src/platform/session.ts"],
    rules: {
      "no-restricted-imports": [
        "error",
        { patterns: mobileBannedImportPatterns, paths: mobileImportPaths },
      ],
    },
  },
  {
    files: ["apps/mobile/{babel,metro}.config.js"],
    languageOptions: { globals: globals.node },
    rules: { "no-restricted-syntax": "off" },
  },
  {
    files: [
      `apps/mobile/src/free-play/**/*.${webWallExtensions}`,
      `apps/mobile/src/app/modo-livre/**/*.${webWallExtensions}`,
    ],
    rules: {
      "no-restricted-imports": [
        "error",
        {
          patterns: [
            ...mobileBannedImportPatterns,
            ...freePlayBansWith(mobileFreePlayTermoModules),
            mobileFreePlayPorts,
            mobileFreePlayDaily,
            sessionTokenGroup,
          ],
          paths: mobileImportPaths,
        },
      ],
    },
  },
  {
    files: ["packages/games/src/**/*.{ts,tsx,mts,cts}"],
    rules: {
      "no-restricted-imports": [
        "error",
        {
          patterns: [
            {
              group: [
                "node:*",
                ...builtinModules,
                "react",
                "react-dom",
                "react-native",
              ],
              message:
                "packages/games is pure TypeScript: only relative imports of its own source are allowed.",
            },
          ],
        },
      ],

      "no-restricted-syntax": [
        "error",
        {
          selector: "ImportExpression",
          message:
            "packages/games is pure TypeScript: dynamic import() is banned (computed specifiers evade the import restriction).",
        },
        {
          selector: "CallExpression[callee.name='require']",
          message: "packages/games is pure TypeScript: require() is banned.",
        },
      ],
    },
  },
  {
    files: [`packages/play/src/**/*.${webWallExtensions}`],
    rules: {
      "no-restricted-imports": [
        "error",
        {
          patterns: [...playWallImportPatterns(), coloredNonogramModulesGroup],
          paths: webWallImportPaths,
        },
      ],
      "no-restricted-globals": ["error", ...platformGlobals],
      "no-restricted-syntax": [
        "error",
        {
          selector: "ImportExpression",
          message:
            "packages/play loads nothing dynamically: the import allowlist never sees `import()` (ADR-0167).",
        },
        {
          selector:
            "MemberExpression[object.name='Intl'][property.name!=/^(Collator|DateTimeFormat|NumberFormat)$/]",
          message:
            "Hermes, the engine of the native apps, has only Intl.Collator, Intl.DateTimeFormat and Intl.NumberFormat: anything else crashes the app (ADR-0167).",
        },
        webRequireCall,
        webNormalForm,
        webCodeExtension,
      ],
    },
  },
  {
    files: [`packages/play/src/free-play/**/*.${webWallExtensions}`],
    rules: {
      "no-restricted-imports": [
        "error",
        {
          patterns: [
            ...playWallImportPatterns(),
            ...freePlayBannedModuleGroups,
            coloredNonogramModulesGroup,
          ],
          paths: webWallImportPaths,
        },
      ],
    },
  },
  walledPlayEngine(
    "crossword",
    ["packages/play/src/free-play/use-free-crossword.ts"],
    [coloredNonogramModulesGroup],
  ),
  walledPlayEngine(
    "sudoku-variants",
    [
      "packages/play/src/free-play/use-free-sudoku.ts",
      "packages/play/src/free-play/generate-sudoku.ts",
    ],
    [coloredNonogramModulesGroup],
  ),
  walledPlayEngine(
    "nonogram-colors",
    ["packages/play/src/free-play/use-free-nonogram.ts"],
    [coloredNonogramModulesGroup],
  ),
  walledPlayEngine(
    "termo-free",
    ["packages/play/src/free-play/use-free-termo.ts"],
    [coloredNonogramModulesGroup],
  ),
  walledPlayEngine(
    "colored-nonogram",
    [
      `packages/play/src/colored-nonogram/**/*.${webWallExtensions}`,
      "packages/play/src/free-play/use-free-colored-nonogram.ts",
    ],
    [],
  ),
  {
    files: [`apps/web/**/*.${webWallExtensions}`],
    rules: {
      "no-restricted-imports": [
        "error",
        {
          patterns: webWallImportPatterns,
          paths: webWallImportPaths,
        },
      ],
      "no-restricted-syntax": [
        "error",
        webDynamicDbImport,
        webDynamicPackageSource,
        webDynamicCrosswordImport,
        webDynamicTermoAnswersImport,
        webDynamicNonogramColorsImport,
        webDynamicSudokuVariantsImport,
        webDynamicTermoFreeImport,
        webDynamicColoredNonogramImport,
        webComputedDynamicImport,
        webRequireCall,
        webNormalForm,
      ],
    },
  },
  {
    files: [
      `apps/web/app/**/*.${webWallExtensions}`,
      `apps/web/src/**/*.${webWallExtensions}`,
      "apps/web/instrumentation-client.ts",
    ],
    rules: {
      "no-restricted-imports": [
        "error",
        {
          patterns: [...webClientImportPatterns, coloredNonogramModulesGroup],
          paths: webWallImportPaths,
        },
      ],
      "no-restricted-syntax": [
        "error",

        webDynamicDbImport,
        webDynamicPackageSource,
        webDynamicCrosswordImport,
        webDynamicTermoAnswersImport,
        webDynamicNonogramColorsImport,
        webDynamicSudokuVariantsImport,
        webDynamicTermoFreeImport,
        webDynamicColoredNonogramImport,
        webComputedDynamicImport,
        webRequireCall,
        webTableNameLiteral,
        webTableNameTemplate,
        webNormalForm,
        webCodeExtension,
      ],
    },
  },
  {
    files: [
      `apps/web/src/free-play/**/*.${webWallExtensions}`,
      `apps/web/src/colored-nonogram/**/*.${webWallExtensions}`,
      `apps/web/app/modo-livre/**/*.${webWallExtensions}`,
    ],
    rules: {
      "no-restricted-imports": [
        "error",
        {
          patterns: [...webClientImportPatterns, ...freePlayBannedModuleGroups],
          paths: webWallImportPaths,
        },
      ],
      "no-restricted-syntax": [
        "error",
        webDynamicDbImport,
        webDynamicPackageSource,
        webDynamicCrosswordImport,
        webDynamicTermoAnswersImport,
        webDynamicNonogramColorsImport,
        webDynamicSudokuVariantsImport,
        webDynamicTermoFreeImport,
        webDynamicColoredNonogramImport,
        webComputedDynamicImport,
        webRequireCall,
        webTableNameLiteral,
        webTableNameTemplate,
        webNormalForm,
        webCodeExtension,
        freePlayDynamicBannedModule,
      ],
    },
  },
  {
    files: [`apps/web/app/modo-livre/**/*.${webWallExtensions}`],
    rules: {
      "no-restricted-imports": [
        "error",
        {
          patterns: [
            ...webClientImportPatterns,
            ...freePlayBannedModuleGroups,
            coloredNonogramModulesGroup,
          ],
          paths: webWallImportPaths,
        },
      ],
    },
  },
  {
    files: [`apps/web/src/colored-nonogram/**/*.${webWallExtensions}`],
    rules: {
      "no-restricted-imports": [
        "error",
        {
          patterns: [
            ...webClientImportPatterns.filter(
              (pattern) => pattern !== coloredNonogramGroup,
            ),
            ...freePlayBannedModuleGroups,
          ],
          paths: webWallImportPaths,
        },
      ],
    },
  },
  {
    files: [
      `apps/web/src/og/**/*.${webWallExtensions}`,

      `apps/web/app/**/opengraph-image.${webWallExtensions}`,

      `apps/web/app/**/twitter-image.${webWallExtensions}`,

      `apps/web/app/cartao/**/*.${webWallExtensions}`,
    ],
    rules: {
      "no-restricted-imports": [
        "error",
        {
          patterns: [
            ...webWallImportPatterns,
            ...ogBannedGameGroups,
            coloredNonogramModulesGroup,
          ],
          paths: webWallImportPaths,
        },
      ],
      "no-restricted-syntax": [
        "error",
        webDynamicDbImport,
        webDynamicPackageSource,
        webDynamicCrosswordImport,
        webDynamicTermoAnswersImport,
        webDynamicNonogramColorsImport,
        webDynamicSudokuVariantsImport,
        webDynamicTermoFreeImport,
        webDynamicColoredNonogramImport,
        webComputedDynamicImport,
        webRequireCall,
        webTableNameLiteral,
        webTableNameTemplate,
        webNormalForm,
        webCodeExtension,
        ogDynamicGamesImport,
      ],
    },
  },
  {
    files: [
      `apps/web/app/modo-livre/**/opengraph-image.${webWallExtensions}`,
      `apps/web/app/modo-livre/**/twitter-image.${webWallExtensions}`,
    ],
    rules: {
      "no-restricted-imports": [
        "error",
        {
          patterns: [
            ...webWallImportPatterns,
            ...freePlayBannedModuleGroups,
            ...ogBannedGameGroups,
            coloredNonogramModulesGroup,
          ],
          paths: webWallImportPaths,
        },
      ],
      "no-restricted-syntax": [
        "error",
        webDynamicDbImport,
        webDynamicPackageSource,
        webDynamicCrosswordImport,
        webDynamicTermoAnswersImport,
        webDynamicNonogramColorsImport,
        webDynamicSudokuVariantsImport,
        webDynamicTermoFreeImport,
        webDynamicColoredNonogramImport,
        webComputedDynamicImport,
        webRequireCall,
        webTableNameLiteral,
        webTableNameTemplate,
        webNormalForm,
        webCodeExtension,
        freePlayDynamicBannedModule,
        ogDynamicGamesImport,
      ],
    },
  },
  prettier,
);
