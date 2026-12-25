# ADR-0078 — The free-play wall is proved on the runtime module graph

**Status:** Accepted — 2026-09-24
**Depends on:** [ADR-0005](./0005-all-content-is-free.md), [ADR-0011](./0011-free-play-is-generated-on-the-client.md), [ADR-0015](./0015-termo-word-list-is-ai-curated-under-mechanical-constraints.md), [ADR-0024](./0024-buffer-stores-validated-content-reads-strip-inside-the-wall.md)
**Amends:** [ADR-0046](./0046-free-play-routes-levels-and-the-ephemeral-session.md) consequence 2; [ADR-0077](./0077-the-play-screen-chrome-is-one-component.md) — its Rejected entry on banning all of `packages/games/src`, and its consequences on the 27 unguarded modules and on `T-WEB-S368` measuring specifiers rather than erasure
**Amended by:** [ADR-0088](./0088-cruzadinha-free-play-ships-the-lexicon-on-its-own-route.md) (#279) — decision 1's `T-WEB-S375` also runs the wall at `packages/play/src/free-play/use-free-crossword.ts`, the one path exempt from the crossword ban: the specifiers that file writes are clean there, and `@miolos/games/crossword` stays banned at any other free-play path.
**Amended by:** [ADR-0102](./0102-player-settings-are-device-local-and-mostrar-erros-is-an-opt-in-assist.md) (#300) — decision 1: `T-WEB-S374` allows `localStorage` in `apps/web/src/settings/settings.ts` and every other I/O pattern stays forbidden there and everywhere else on the graph.
**Amended by:** [ADR-0114](./0114-termo-free-play-draws-from-a-pool-that-is-never-a-daily-answer.md) (#333) — decision 1's walled source is `packages/games/src/termo-answers`, not `termo`; decision 2's directory ban becomes an allow-list of the reused `termo/` modules.
**Amended by:** [ADR-0149](./0149-game-settings-follow-the-account-on-devices-that-opt-in.md) (#317) — decision 1 holds on free play's own graph; the sync module rides the root layout.
**Amended by:** [ADR-0150](./0150-free-play-campo-minado-keeps-a-best-time-per-level-and-offers-a-custom-size.md) (#425) — decision 1: `T-WEB-S374` exempts a second named store, `packages/play/src/free-play/minesweeper-store.ts`, for the platform's storage port alone.
**Amended by:** [ADR-0167](./0167-the-shared-play-logic-is-a-package-behind-platform-ports.md) (#476) — decision 1: the graph starts from `packages/play/src/free-play` too; `T-WEB-S374` also counts a use of the platform's `http` or `storage` port as I/O, and the settings store it exempts is `packages/play/src/settings/settings.ts`, for the storage port alone; `T-WEB-S375` re-spells the package's relative specifiers as `@miolos/play/…`. Decision 3: normal form binds `packages/play/src` as well.
**Amended by:** [ADR-0171](./0171-how-native-boards-are-drawn-touched-and-read-aloud.md) (#479) — the graph proof covers `apps/mobile` free play too (`T-WEB-S1540`): no network or storage I/O beyond the settings port, and no `expo-sqlite`, `expo-file-system` or `expo/fetch`.
**Amended by:** [ADR-0189](./0189-native-campo-minado-taps-one-grid-and-lets-the-page-scroll.md) (#485) — decision 1: the app's free play also reaches the Campo Minado store that ADR-0150 exempts.

## Context

The free-play wall was a list of module names under `no-restricted-imports`, attached to `src/free-play/**` and `app/modo-livre/**` only. A module outside those directories that sits on both graphs is a one-hop door the list cannot see: `termo/termo-screen` reaches `api/client` and `session/bootstrap` and was not on the list, nor were the daily route pages (#255). The list also matched strings, so `../play/sync.ts`, `../x/../play/sync` and `../play//sync` walked past a ban written as `**/play/sync` (#201). And the games deep-path ban covered only `packages/games/src/termo` (#257).

## Decision

1. **The proof is the runtime graph.** `T-WEB-S374` walks the value edges of every free-play file (`valueClosureOf` in `apps/web/test/module-graph.ts`) and asserts no module on it does network or storage I/O, and none lives in `packages/db/src` or `packages/games/src/termo`. `T-WEB-S375` puts every bare specifier any graph member writes, and the relative specifiers of its `apps/web` members, through the real `eslint.config.mjs` at a free-play path. T-WEB-S368 is retired; S375 covers it on runtime edges and deliberately no longer checks the chrome's type-only edges.
2. **The name list stays, as editor feedback.** Termo is banned from free play as a directory (`**/termo`, `**/termo/**`), not by name.
3. **Import specifiers are in normal form.** Two structural selectors: `webNormalForm` (no `.` or empty segment, `..` only as a leading run, no `?query` or `#fragment` — a suffix the bundler strips but every ban reads) in every `apps/web` block, and `webCodeExtension` in `app/` and `src/`. Source under `app/` and `src/` is TypeScript only (`T-WEB-S378`): a JS file escapes `tsc` and the graph proof's entries.
4. **`packages/games/src` is unreachable by relative path from all of `apps/web`**, static and dynamic. Games are reached through `@miolos/games[/<game>]`.
5. The module resolver throws on a relative or `@miolos/*` specifier that resolves to nothing, CSS aside, so the graph cannot silently lose an edge.

## Rejected

- **Appending each new door's name.** It drifts: the next screen root is a door again the day it lands.
- **Following type edges.** `import type` is erased at build. Following it fails today on `../play/play-record`, which no browser ever loads.
- **Deriving the lint probe from closure members.** ADR-0077's reason stands: 46 false positives from `@miolos/core` re-spelled as banned deep paths.

## Consequences

- ADR-0077 deferred the games-wide ban as out of scope; this ADR does it, and re-founds `T-LINT-S41`, `S42`, `S57` and `S58` in place — their clean controls move to package specifiers.
- ADR-0077's consequence that S368 "measures the specifiers, not the erasure" is amended: the check now measures runtime edges.
- The type-edge regex must keep `import { type X }` as a value edge — it is one under `verbatimModuleSyntax`. `T-WEB-S374` reds if it drops a real value edge.
- The walker cannot see `new Worker(new URL(…))` edges. None exist in `apps/web` today.
- The I/O scan does not see Next.js navigation requests (`<Link>` prefetch, `router.prefetch`); like the root layout's `POST /session` in ADR-0046 decision 8, they are framework traffic, outside what the scan measures.
- The OG block's games ban names only the package specifiers; the deep spellings live in the shared arrays, so a hit reports once.
