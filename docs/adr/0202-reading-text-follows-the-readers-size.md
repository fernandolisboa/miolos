# ADR-0202 — Reading text follows the reader's size; boards and keys follow the screen

**Status:** Accepted — 2026-12-31 (issue #553)
**Amends:** [ADR-0103](./0103-boards-size-from-the-space-they-have-not-from-fixed-cells.md) decisions 4 (folds in em) and 8 (the clue bar at large text); [ADR-0198](./0198-a-full-grid-that-is-wrong-says-so.md) decision 6 (the slot's height).

## Context

All type was in px, so a browser text size of 200% changed nothing. Separately,
some controls had names that did not contain the words drawn on them, so voice
control could not reach them.

## Decision

1. **Type is rem** (px / 16), including the `--text-*` tokens. Width folds
   (`@media`, `@container`) are em or rem: an em media query follows the browser's
   text size, so 1440px at 200% takes the phone layout, as page zoom does.
2. **What stays px:** board cells and their marks, the Nonogram rail numbers and
   Cores chips, letter and digit keys, the (i) glyph, thumbnails, and the cell
   geometry folds of Campo Minado. `apps/web/test/large-text.test.ts` holds the
   list. Cruzadinha clue text is prose and grows, and so do the caps of its clue
   bar and lists. Spacing, borders, shadows and touch targets stay px.
3. **Below 19.5em** (312px at default text; 390px from 125%) rows that hold two
   long things stack into one column.
4. **The words that label a control are in its name.** A mark that is not a label
   (a cell's clue number, the count on a Sudoku key, a switch's state, a loading
   placeholder) is drawn with `content: attr(data-text)`, so it is in no name.
5. **Exceptions.** A phone page title grows until its longest word fills the
   column. Chart ticks (each bar has a full name) and the archive's weekday
   heads grow only to their column.
6. The app's text-size policy lands with its own change.

## Consequences

- The `--board-below` mirrors of ADR-0103 stay valid: every row they count is
  keys or the (i), all px.
- A new px type size fails the test; add it to the list only if it is a mark.
- Layout is checked in a browser by setting its default font size, not by
  zoom. No gate runs a browser for this.

## Rejected

- **px folds with capped titles.** At 200% a 330px rail would hold a 108px title.
- **`font: -apple-system-body`.** It sets its own size on iOS Safari only, where
  the aA menu already works.
