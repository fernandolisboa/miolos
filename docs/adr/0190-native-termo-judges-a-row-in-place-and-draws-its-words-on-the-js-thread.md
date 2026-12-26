# ADR-0190 — Native Termo keeps a row mounted through its reveal and draws its words on the JS thread

**Status:** Accepted — 2026-12-25 (issue #487)
**Depends on:** [ADR-0135](./0135-termo-free-play-offers-dueto-and-quarteto.md), [ADR-0171](./0171-how-native-boards-are-drawn-touched-and-read-aloud.md), [ADR-0186](./0186-native-cruzadinha-types-with-its-own-keys.md)
**Amends:** [ADR-0106](./0106-the-termo-current-row-is-editable.md) decision 5 (the app has no roving focus: the caret's cell carries the row's name); [ADR-0114](./0114-termo-free-play-draws-from-a-pool-that-is-never-a-daily-answer.md) decision 4 (the allow-list gains `row-view`, and the app has its own list for its own `termo/` folder); [ADR-0135](./0135-termo-free-play-offers-dueto-and-quarteto.md) decisions 5 and 6 (the app has no lazy chunk, and its layout is arithmetic); [ADR-0171](./0171-how-native-boards-are-drawn-touched-and-read-aloud.md) decision 5 (a row that takes no touch is one element, not five) and its cell type consequence, with [ADR-0186](./0186-native-cruzadinha-types-with-its-own-keys.md) decision 7 (letters reach 34 dp in the 20 px cut); [ADR-0172](./0172-the-app-is-checked-as-a-release-build-on-both-platforms.md) decision 6 (*Partida de Termo* joins the development screens); [ADR-0173](./0173-native-free-play-generates-on-a-worker-runtime.md) decision 1 (no worker for this game)

## Context

Termo is typed, like the Cruzadinha, but it has no stroke, no clock, no hint and no undo, and one to four boards share a phone with a keyboard. Its one moving part is the reveal: a sent word waits with dashed edges, then its tiles take their colours one after the other. The site gets that from a CSS transition on cells that stay in the page.

## Decision

1. **A word is held in one commit and judged in a later one.** `useTermoBoard` (`packages/play`, the daily and the site too) only dispatches on *enter*; a layout effect judges the held word, so a letter that already waits finds it judged. The site's `Board` reads its size while the word is held: the browser then has the held style to start the reveal from, even when no frame is painted in between. Before, the free board could do both in one commit, and an *enter* tapped before the last letter had rendered was lost.
2. **The held row and the judged row are the same mounted views** (`TermoRow`, `src/termo/termo-board.tsx`). A Reanimated CSS transition moves the edge, the face, the letter and the line, 60 ms apart per tile. The line under or through a letter is always mounted, at opacity 0, so that it can fade in. Reanimated starts from its own copy of the held style, painted or not. `IOS_CSS_CORE_ANIMATION`, off in 4.7.1, would start from the screen: check the reveal again before it is on. Reduced motion takes the transitions out. The win's glow starts after the reveal (`EndingStage`'s `lead`).
3. **The line is a view, not `textDecoration`** (`src/ui/lined-letter.tsx`): Android cannot set its thickness, colour or offset.
4. **Its own well and layout** (`termo-well.tsx`, `layout.ts`): the site's measures as arithmetic. Every tile is 24 dp or more; a short screen scrolls. Quarteto drops the title, and its rules stay in the *Variante* sheet. Letters go from 14 to 34 dp in the 20 px optical cut, and the card's words are 34 dp in the 26 px one: beside the site's they look the same, so no font is added.
5. **`PlayPage` is the page under every game** (`src/play/play-page.tsx`): the desk, the top row and the title. `PlayFrame` keeps what a grid game adds, and Termo builds on the page alone.
6. **A screen reader hears a judged, waiting or empty row as one element.** The current row is five buttons. The caret's button starts with the row's name, and with *palavra N de M* in a variant. On the other open boards the current row is one element.
7. **No worker.** A draw splits 1,074 words, far under a millisecond. The cost is the guess dictionary, a set of 18,209 words built once, when the screen's module first loads: 8 to 13 ms cold in Hermes on a server. The JS thread needs it to judge, so a worker would not save it.

## Consequences

- `src/termo/` takes any `VariantBoard`, and the daily (#488) draws with it. A held word goes again by its button, on `online` and when the app comes back; after a server fault there is no timer.
- The app's bundle holds the free pool, as the site's `/modo-livre/termo` does, and never the answers: `check-bundle.mjs` and `T-WEB-S2012`.
- In free play a loss goes straight to its card, and the finished boards are read there.
- Jest replaces Reanimated by a stub: tests pin which views carry which transition. Only a device shows it, and only a person can judge it (`docs/pending-fernando.md`).

## Rejected

- **A worker runtime:** it would do the cheap part, the draw, and leave the dictionary where it is.
- **A dictionary built on first use:** it only moves the pause to the first *enter*.
- **`textDecorationLine`:** fine on iOS, a hairline in the letter's colour on Android.
- **`BoardWell` and `PlayFrame` with more switches:** Termo would turn off the hint, the undo pair, the reset, the clock and the square board, one by one.
