# ADR-0186 — The native Cruzadinha types with its own keys

**Status:** Accepted — 2026-12-24 (issue #486)
**Depends on:** [ADR-0171](./0171-how-native-boards-are-drawn-touched-and-read-aloud.md), [ADR-0173](./0173-native-free-play-generates-on-a-worker-runtime.md), [ADR-0174](./0174-native-sudoku-taps-cells-and-races-three-workers.md)
**Amends:** [ADR-0088](./0088-cruzadinha-free-play-ships-the-lexicon-on-its-own-route.md) decision 1 (the app's worker and its development screens import the lexicon engine too); [ADR-0171](./0171-how-native-boards-are-drawn-touched-and-read-aloud.md) decision 5 (a block is not a button, and a letter cell has no write actions) and its consequence on cell type size (letters reach 32 px); [ADR-0172](./0172-the-app-is-checked-as-a-release-build-on-both-platforms.md) decision 6 (*Partida de Cruzadinha* joins the development screens); [ADR-0174](./0174-native-sudoku-taps-cells-and-races-three-workers.md)'s consequence on *Motor* (its freeze check makes 20 Cruzadinhas of 7×7 too); [ADR-0030](./0030-grid-games-are-composite-widgets-one-tab-stop-roving-focus.md) decision 5 (in the Cruzadinha a letter with nothing selected is written, on the site too)
**Amended by:** [ADR-0189](./0189-native-campo-minado-taps-one-grid-and-lets-the-page-scroll.md) (#485) — decision 2: `Desk` also counts the end of a glide, so a key pressed then writes nothing.
**Amended at #488** (no ADR) — decision 1: the daily ships too, on the same board, clues and keys.
**Amended at #530** (no ADR) — decision 2: a key is the `Manual` gesture of ADR-0189 decision 1, not a tap, because a tap activates on the lift and on Android that keeps the lift from the page's scroll. The 20 dp of slop stays; there is no time limit, and a finger may leave the key within the slop.
**Amended by:** [ADR-0190](./0190-native-termo-judges-a-row-in-place-and-draws-its-words-on-the-js-thread.md) (#487) — decision 7: Termo's letters reach 34 dp in the same cut.

## Context

The Cruzadinha is the first native game that is typed: a board, a clue, a list of clues and a letter keyboard. A player types with two thumbs, and the page scrolls when the list is open.

## Decision

1. **Free play only.** `apps/mobile/src/free-play/off-thread.ts` imports `@miolos/games/crossword` and generates on the first worker. The daily waits for #488.
2. **Each key is one Gesture Handler tap** (`src/ui/tap-key.tsx`), with 20 dp of slop and a minute of hold, on the JS thread. Taps of different fingers do not cancel each other, so fast typing loses no letter. On iOS a drag fails the tap; a still finger that stops a moving page is checked by a person. On Android it does not, so `Desk` counts the times its scroll view takes a touch (a drag, or a finger that stops a moving page) and the key drops a tap during which the count moved. A screen reader reaches the key through `cellAccess`.
3. **Cells stay `Pressable`** (ADR-0174). A block is a plain named view: the app has no arrow keys, so selecting a block has no use. A letter cell has no write actions for a screen reader, because the keys write and erase.
4. **The clue list stays inline, as on the site.** Opening it shrinks the board to its floor (200 px for 5×5, 232 px for 7×7, times 0.98), and choosing a clue folds it. So `BoardWell` draws its content out of the flow, for every game, or the card would hold the well open.
5. **The caret is spoken.** No focus follows it, so the app announces the selected cell when it moves or its content changes, with the wrong mark, and the clue when it changes.
6. **The reducer picks the first cell.** A letter or an erase with nothing selected acts on the first white cell, for the site too, where DOM focus did it before.
7. **One font cut.** A 32 px letter in the 20 px optical cut looks the same as the 32 px cut beside it, so no font is added.

## Consequences

- The lexicon (9,623 entries) loads with the first screen that imports the worker module, Binairo and Sudoku included. It takes 5 ms the first time on Hermes bytecode on a server. The hub and the index do not reach it (`T-WEB-S1902`).
- Cell names, the clue texts, the hint readout, the size choice and the free board hook are shared in `packages/play`.
- CI has no phone: two-thumb typing, a scroll that starts on the keyboard and one letter per screen reader double tap are checked by a person (`docs/pending-fernando.md`).

## Rejected

- **A `Pressable` per key:** React Native gives a touch to a second one only after the first is released.
- **Raw `onTouchStart` and `onTouchEnd`:** Android sends the second finger's events to the first finger's view, and on iOS a scroll ends a touch instead of cancelling it.
- **The clue list in a sheet:** the site keeps it beside the board, and a sheet would hide the board while a clue is chosen.
