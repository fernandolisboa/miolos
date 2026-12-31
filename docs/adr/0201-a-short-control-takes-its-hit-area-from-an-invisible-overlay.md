# ADR-0201 — A short control takes its hit area from an invisible overlay

**Status:** Accepted — 2026-12-31 (issue #552)
**Amends:** [ADR-0142](./0142-redo-replays-undone-steps-until-a-new-move.md) decision 6 (no 40px exception to the 44px target).

## Context

Back links, the variant trigger, the (i) buttons and several buttons drew under
44px. Padding or a `min-height` would move the layout or change the drawing.

## Decision

- `apps/web/src/components/hit-area.module.css` `.target` draws a `::before`
  that grows only the axis short of `--touch-target-min`. A control composes it.
- A sheet that composes it declares no `position` or `::before` on that class.
- Where a neighbour or a pseudo-element is in the way, the control has its own
  rule: the rules (i) and the variant trigger stack above the board; Desfazer
  and Refazer grow outward up to 389px; a Cruzadinha clue row takes a
  `min-height` on a coarse pointer, so rows never overlap.
- Exempt: board cells
  ([ADR-0035](./0035-the-nonogram-board-is-a-ruled-continuous-field.md)
  decision 7, the floor of
  [ADR-0103](./0103-boards-size-from-the-space-they-have-not-from-fixed-cells.md));
  a letter key's width only
  ([ADR-0042](./0042-the-termo-board-is-read-only-output.md) decision 7), its
  height stays 44px or more;
  a link inside a sentence; archive calendar days under 390px
  ([ADR-0159](./0159-the-archive-calendar-picks-months-and-years-in-place.md));
  the 36px-wide Cores palette segment
  ([ADR-0132](./0132-the-coloured-nonogram-is-a-free-play-variant-loaded-on-demand.md)).

## Consequences

- Nothing moves on screen. The layout cannot show a hit area that is too small
  or one that covers a neighbour: check with `elementFromPoint` in a browser.
- Never compose it on `.hint`, which uses both pseudo-elements for its label.
