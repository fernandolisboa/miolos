# @miolos — packages/ui

Design tokens and primitives for the "Ateliê" visual system (see root [`DESIGN.md`](../../DESIGN.md) and the winning references in [`docs/design/006-handoff-design-winner-atelie/`](../../docs/design/006-handoff-design-winner-atelie/)).

- `src/tokens.ts`: the values, both themes. `pnpm --filter @miolos/ui generate:tokens` writes [`tokens.css`](./tokens.css) from them; never edit the CSS by hand.
- `src/accents.ts`: each accent's palette key, and which paper its label takes.
- `src/brand-mark.ts`: the brand mark's outline and cells, drawn by both apps.
- `src/key-glyphs.ts`: the paths of the key icons (erase, enter, pencil), on a 24×24 box.

Constraints that bind this package (CLAUDE.md invariants):

- Tokens and primitives only — never a cross-platform component abstraction (ADR-0002). A primitive is a value or a pure value-returning function with no JSX.
- Shared **web** components may live here only once a second consumer exists; until then they belong in `apps/web`.
