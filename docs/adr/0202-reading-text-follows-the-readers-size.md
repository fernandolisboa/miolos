# ADR-0202 — Reading text follows the reader's size; boards and keys follow the screen

**Status:** Accepted — 2026-12-31 (issue #553)
**Amends:** [ADR-0056](./0056-the-record-snapshot-cache-is-per-key-and-the-done-chip-wears-the-hub-word.md) decision 3 (the card's name starts with the words on it); [ADR-0103](./0103-boards-size-from-the-space-they-have-not-from-fixed-cells.md) decisions 4 (folds in em) and 8 (the clue bar at large text); [ADR-0156](./0156-each-daily-is-its-own-taped-card-and-no-card-sits-alone-on-a-row.md) decision 4 (one column under 19.5em); [ADR-0198](./0198-a-full-grid-that-is-wrong-says-so.md) decision 6 (the slot's height).

## Context

All type was in px, so a browser text size of 200% changed nothing, and the app
had no rule for the system's text size. Separately, some controls on the site had
names that did not contain the words drawn on them, out of voice control's reach.

## Decision

1. **Type is rem** (px / 16), including the `--text-*` tokens. Width folds
   (`@media`, `@container`) are em or rem: an em media query follows the browser's
   text size, so 1440px at 200% takes the phone layout, as page zoom does. A px
   type size or width in an earlier ADR is its value at default text.
2. **What stays px:** board cells and their marks, the Nonogram rail numbers and
   Cores chips, letter and digit keys, the (i) glyph, thumbnails, and the folds
   that follow board cells (the Nonogram's 480px floor, Campo Minado's 1280px
   pair and container queries). `apps/web/test/large-text.test.ts` holds the
   list. Cruzadinha clue text is prose and grows, and so do the caps of its clue
   bar and lists. Spacing, borders, shadows and touch targets stay px.
3. **Below 19.5em** (312px at default text; 390px from 125%) rows that hold two
   long things stack into one column.
4. **The words that label a control are in its name**, first where an
   `aria-label` adds a sentence. A mark that is not a label (a cell's clue
   number, the count on a Sudoku key, a switch's state) is drawn with
   `content: attr(data-text)` inside an `aria-hidden` element or a control named
   by `aria-label` or `aria-labelledby`: browsers do put `::before` text in a
   name computed from content.
5. **Exceptions.** A phone page title grows until its longest word fills the
   column. Chart ticks (each bar has a full name) and the archive's weekday
   heads grow only to their column.
6. **In the app** `Text` (`apps/mobile/src/ui/text.tsx`) grows to 2x, and
   `BoardText` and `AnimatedBoardText` never grow: boards, keys, the (i). SVG
   text never scales. ESLint bans React Native's `Text` and `Animated.Text`
   everywhere else.
7. **The app folds at the same 19.5em**, width over the capped scale. Boxes
   around words grow by that scale, and sheets and the Hoje menu scroll.
8. **Android drops a tight line height** (under 1.3 times the font size) when the
   scale is over 1: Android 14 scales large type and `lineHeight` on different
   curves, so 20 on 24 is drawn as 34 on 36.

## Consequences

- The `--board-below` mirrors of ADR-0103 stay valid: every row they count is
  keys or the (i), all px.
- A new px type size fails the test; add it to the list only if it is a mark.
- Layout is checked in a browser by setting its default font size, not by
  zoom. No gate runs a browser for this.
- The app's large text is only seen on a device: `.maestro/texto-grande.yaml`
  shoots it at XXXL on iOS and at 2.0 on a 360dp Android.

## Rejected

- **px folds with capped titles.** At 200% a 330px rail would hold a 108px title.
- **A smaller cap for the app's headings.** Android's `maxFontSizeMultiplier`
  caps the font size but not the line height or letter spacing.
- **`font: -apple-system-body`.** It sets its own size on iOS Safari only, where
  the aA menu already works.
