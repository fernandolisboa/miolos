# ADR-0202 — Reading text follows the reader's size; boards and keys follow the screen

**Status:** Accepted — 2026-12-31 (issue #553)
**Amends:** [ADR-0056](./0056-the-record-snapshot-cache-is-per-key-and-the-done-chip-wears-the-hub-word.md) decision 3 (the card's name starts with the words on it); [ADR-0103](./0103-boards-size-from-the-space-they-have-not-from-fixed-cells.md) decisions 4 (folds in em) and 8 (the clue bar at large text); [ADR-0156](./0156-each-daily-is-its-own-taped-card-and-no-card-sits-alone-on-a-row.md) decision 4 (one column under 19.5em); [ADR-0198](./0198-a-full-grid-that-is-wrong-says-so.md) decision 6 (the slot's height).

## Context

All type was in px, so a browser text size of 200% changed nothing, and the app had no
rule for the system's. Some site controls had names without the words drawn on them.

## Decision

1. **Type is rem** (px / 16), `--text-*` included, and width folds are em or rem, so
   1440px at 200% takes the phone layout, as page zoom does. A px type size or width in
   an earlier ADR is its value at default text.
2. **Marks stay px:** keys, board cells and the folds that follow them
   (`apps/web/test/large-text.test.ts` holds the list), and spacing, borders, shadows
   and touch targets. Cruzadinha clues are prose and grow, with their bar and lists.
3. **Below 19.5em** (312px at default text) pairs of long things stack, on both.
4. **The words on a control are in its name**, first. A mark that is not a label is
   drawn with `content: attr(data-text)` inside an `aria-hidden` element or a control
   named by `aria-label(ledby)`: browsers put `::before` text in a computed name.
5. **Some text grows less:** chart ticks and the archive's weekday heads to their
   column, a phone page title on the site until its longest word fills it. In the app
   the seven weekday heads do not grow: at 2x on 360dp they ran into one another.
6. **In the app** `Text` (`apps/mobile/src/ui/text.tsx`) grows to 2x; `BoardText`,
   `AnimatedBoardText` and SVG text never grow. ESLint bans React Native's `Text`
   elsewhere. The fold reads the width over the capped scale, boxes around words grow by
   it, and sheets and the Hoje menu scroll.
7. **App titles grow to 2x.** A `PageFrame` title shrinks to fit one line if it is one
   word, else two: at 2x on 360dp "Estatísticas" and "Privacidade" would break inside.
8. **Android drops a line height under 1.3 times the font** when the scale is over 1:
   Android 14 scales large type and `lineHeight` on different curves.
9. **Larger text takes more rows:** the app's clue bar holds four lines at any scale
   over 1, and ADR-0198's full-but-wrong line two where the screen stacks.

## Consequences

- ADR-0103's `--board-below` mirrors stay valid: every row they count is px.
- A new px type size fails the web test; list it only if it is a mark.
- An archive date title can still break "novembro" at a linear 2x on 360dp.
- No gate runs a browser: check by setting its default font size, not by zoom. The app's
  large text is only seen on a device, in `.maestro/texto-grande.yaml`'s shots.

## Rejected

- **px folds with capped titles:** at 200% a 330px rail would hold a 108px title.
- **A smaller cap for the app's headings:** `maxFontSizeMultiplier` leaves Android's
  line height and letter spacing uncapped.
- **`font: -apple-system-body`:** iOS Safari only, where the aA menu already works.
