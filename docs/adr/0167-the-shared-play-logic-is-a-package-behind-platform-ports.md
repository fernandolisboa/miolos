# ADR-0167 — The shared play logic is a package, `packages/play`, behind platform ports

**Status:** Accepted — 2026-12-24 (issue #476)
**Amends:** [ADR-0029](./0029-shared-daily-play-layer-in-apps-web-src-play.md) decision 1: the non-visual half of the shared layer leaves `apps/web`; [ADR-0018](./0018-i18n-is-an-in-repo-typed-message-module.md): the messages move with it, just ahead of their second consumer (#477), because the logic they serve moves now; [ADR-0078](./0078-the-free-play-wall-is-proved-on-the-runtime-module-graph.md) decisions 1 and 3: the proof and the normal form cover the package; [ADR-0088](./0088-cruzadinha-free-play-ships-the-lexicon-on-its-own-route.md) decision 1: the lexicon's one importer lives in the package
**Amended by:** [ADR-0171](./0171-how-native-boards-are-drawn-touched-and-read-aloud.md) (#479) — decision 1: the pointer code that stays in an app is its event wiring; the rules of a stroke are shared, in `play/stroke-tracker.ts`.
**Depends on:** [ADR-0002](./0002-plain-react-web-ui-not-universal-rn-web.md), [ADR-0046](./0046-free-play-routes-levels-and-the-ephemeral-session.md)

## Context

The native apps (#151) need the web's play logic: reducers, hooks, the play record, the completion sync, settings, the day and copy. It lived in `apps/web/src`, and a dozen of its modules read `window`, `document`, `localStorage`, `fetch` or `process.env` directly. ADR-0002 keeps the screens separate per platform; it says nothing against sharing what has no pixels.

## Decision

1. **`@miolos/play` holds the shared play logic and each game's non-visual modules**, source-only like `packages/core`. Binairo is first; the other six games follow by the same seams (#478). JSX, styles, pointer and keyboard code stay in the app that draws them. Which key sits where on the on-screen keyboards (`play/qwerty.ts`) is shared data; focus, events and drawing are not.
2. **The folders mirror the ones the files left**, and the specifier keeps them: `packages/play/src/play/sync.ts` is `@miolos/play/play/sync`. The doubled `play` is deliberate: the free-play bans match path tails (`**/play/sync`), so they hold without a rewrite. No root barrel (it would put every game on every route) and no re-export shims in `apps/web`.
3. **`src/platform.ts` is the only door to the runtime**: `storage`, `http`, `lifecycle`, `runtime`. A port has only what the moved code calls. What both runtimes already have (timers, `requestAnimationFrame`, `performance.now`, `console`) is declared in `src/globals.d.ts`, not made a port.
4. **One `installPlatform` per process, before the first render.** The web installs `src/platform/web-platform.ts` from `instrumentation-client.ts`, which Next runs before `hydrate`. Until then the platform is inert: no store, no server, visible, online. Server rendering runs on that default.
5. **The package's import wall is an allowlist**: its own `src`, `react`, `zod`, `@miolos/core`, `@miolos/games` and the subpath of each game that has moved (`playEngines` in `eslint.config.mjs`). `import()` and `require()` are banned, as the allowlist cannot see them. Browser and Node globals are banned too, and `lib: ["ES2023"]` keeps them from typechecking. `Intl` is limited to `Collator`, `DateTimeFormat` and `NumberFormat`, the three Hermes has. `src/free-play/**` carries free play's bans on top.
6. **`react` is the exact version the Expo SDK pins** (19.3.0 for SDK 58), in every workspace. A second copy breaks hooks.

## Consequences

- Storage keys and JSON are unchanged, so a record written before the move is read after it. `T-PLAY-S3` pins both literally.
- A store read before install shows defaults and loses nothing on disk. No module may read a port while it is being evaluated.
- The graph and source tests walk `packages/play/src` as well as `apps/web`. A new source walker must too.
- `vi.resetModules()` would drop the install, so `apps/web/test/setup.ts` installs from a mock factory of the platform module.
- A React bump waits for the Expo SDK, or moves with it.
- A new game adds its engine's entry to the allowlist. A walled engine (`crossword`, `nonogram-colors`, `colored-nonogram`, `sudoku-variants`, `termo-free`) is exempted for the one file that may import it (for Cores, its own folder and its free-play hook; for `sudoku-variants`, also `generate-sudoku.ts`), never for the package.

## Rejected

- **A React context for the platform:** the sync queue, the session mint and the stores are module-level and run outside any component.
- **Installing from a side-effect import in the root layout:** a page boundary can hydrate before the layout's client chunk lands.
- **Leaving the code in `apps/web` and importing it from the native app:** its DOM types and Next's bundler settings would come along.
