# ADR-0018 — i18n is an in-repo typed message module, not a library

**Status:** Accepted — 2026-07-31
**Amended by:** [ADR-0052](./0052-medals-are-derived-facts-plus-curated-grants.md) — the copy-home sentence — *"All UI copy and metadata strings live here [messages.ts]; components never carry string literals."* — is narrowed: bulk per-item copy whose MEASURED bundle cost forces it out of the shared module (the 23-record medal catalog, whose ~2 KB of prose a `messages.ts` export carried into 15 of 17 routes' first-load chunks) may live in its own typed in-repo module under this ADR's same contract — typed, in-repo, composed, `as const` — while the surface's chrome stays in `messages.ts` and the i18n barrel does NOT re-export the split module (a re-export recreates the leak). Components still never carry string literals. Scope: measured bulk per-item copy only; `messages.ts` remains the default home for everything else. Multiple `Amended by:` lines stack.
**Amended by:** [ADR-0132](./0132-the-coloured-nonogram-is-a-free-play-variant-loaded-on-demand.md) (#372) — the ADR-0052 narrowing extends to copy rendered only inside a lazy chunk: it may live beside that chunk when its bytes would otherwise ride every route (`colored-nonogram/copy.ts`, 303 B of strings that ride the Cores chunk alone).
**Amended by:** [ADR-0136](./0136-campo-minado-free-play-screen.md) (#373) — Campo Minado's screen copy lives in `minesweeper/messages.ts`, outside `messages.ts`: moving it in would add 741 bytes of first-load JS to 31 of 37 routes. Same contract: typed, in-repo, `as const`, not re-exported by the barrel.
**Amended by:** [ADR-0150](./0150-free-play-campo-minado-keeps-a-best-time-per-level-and-offers-a-custom-size.md) (#425) — free-play Campo Minado's level, Personalizado and best-time copy lives in `minesweeper/free-messages.ts`, so the daily routes stop shipping it. Same contract: typed, in-repo, `as const`, not re-exported by the barrel.
**Amended by:** [ADR-0167](./0167-the-shared-play-logic-is-a-package-behind-platform-ports.md) (#476) — the module lives in `packages/play/src/i18n/`. Its second consumer is the native app (#151, #477), and the move lands just ahead of it. The contract holds: typed, in-repo, `as const`, and the split per-game copy modules stay out of the barrel.
**Amended by:** [ADR-0165](./0165-the-native-clients-are-expo-with-screens-written-for-native.md) (#481) — copy that only the installed app shows lives in `apps/mobile/src/copy.ts`, under the same contract; words both show stay in `messages.ts`.
**Amended at #540** — the 404 and error copy lives in `apps/web/src/errors/copy.ts`: error boundaries ship with every route and must not depend on the shared module. The titles and descriptions of the web's pages live in `apps/web/src/metadata/copy.ts`: only the server reads them, and in `messages.ts` they would reach every client and the app. Same contract: typed, in-repo, not re-exported by the barrel.
**Depends on:** [ADR-0013](./0013-canonical-domain-and-pt-br-routes.md)

## Context

ADR-0013 requires user-facing strings externalized from the first screen, with route slugs living alongside the i18n strings. v1 is pt-BR only. An i18n library (next-intl and kin) buys locale negotiation, middleware and message-format runtimes that a single-locale product will not exercise, at the cost of a dependency — and CLAUDE.md says prefer fewer dependencies.

## Decision

An in-repo typed module under `apps/web/src/i18n/`:

- `messages.ts` — `export const messages = { … } as const` plus `export type Messages = typeof messages`. Pure values and pure value-returning functions (e.g. `completedOfTotal(done, total)`). All UI copy and metadata strings live here; components never carry string literals.
- `routes.ts` — `routeSlugs` map: English identifiers, pt-BR slugs, satisfying ADR-0013's "route slugs live with the i18n strings" from the first screen.
- The locale tag itself is exported (`locale = "pt-BR"`), used for `<html lang>` and `Intl` APIs, so locale tags are externalized too.

The module is web-only for now; it moves to a package only when a second consumer exists, per ADR-0002's rule for shared code.

## Rejected

- **next-intl (or any i18n library):** a dependency plus runtime indirection and middleware for exactly one locale.
- **Hardcoded strings "until i18n matters":** violates ADR-0013 and makes later extraction archaeology.

## Consequences

- Adding copy means editing one typed module; the compiler catches missing or misspelled keys at the call site.
- **Revisit trigger:** a second locale, or a second consumer of the strings. The `Messages` type is the migration contract — any library adopted later must be able to represent it.
