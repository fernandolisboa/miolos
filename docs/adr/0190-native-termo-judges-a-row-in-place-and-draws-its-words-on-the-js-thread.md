# ADR-0190 — Native Termo keeps a row mounted through its reveal and draws its words on the JS thread

**Status:** Accepted — 2026-12-25 (issue #487)
**Depends on:** [ADR-0135](./0135-termo-free-play-offers-dueto-and-quarteto.md), [ADR-0171](./0171-how-native-boards-are-drawn-touched-and-read-aloud.md), [ADR-0186](./0186-native-cruzadinha-types-with-its-own-keys.md)
**Amends:** [ADR-0106](./0106-the-termo-current-row-is-editable.md) decision 5 (the app has no roving focus: the caret's cell carries the row's name); [ADR-0114](./0114-termo-free-play-draws-from-a-pool-that-is-never-a-daily-answer.md) decision 4 (the allow-list gains `row-view`, and the app has its own list for its own `termo/` folder); [ADR-0135](./0135-termo-free-play-offers-dueto-and-quarteto.md) decisions 5 and 6 (the app has no lazy chunk, and its layout is arithmetic); [ADR-0171](./0171-how-native-boards-are-drawn-touched-and-read-aloud.md) decision 5 (a row that takes no touch is one element, not five); [ADR-0172](./0172-the-app-is-checked-as-a-release-build-on-both-platforms.md) decision 6 (*Partida de Termo* joins the development screens); [ADR-0173](./0173-native-free-play-generates-on-a-worker-runtime.md) decision 1 (no worker for this game)

## Context

Termo is typed, like the Cruzadinha, but it has no stroke, no clock, no hint and no undo, and one to four boards share a phone with a keyboard. Its one moving part is the reveal: a sent word waits with dashed edges, then its tiles take their colours one after the other. The site gets that from a CSS transition on cells that stay in the page.

## Decision

1. **A word is held in one commit and judged in a later one.** `useTermoBoard` (`packages/play`, the daily and the site too) only dispatches on *enter*; an effect judges the held word. Before, the free board could do both in one commit, and an *enter* tapped before the last letter had rendered was lost.
2. **The held row and the judged row are the same mounted views** (`TermoRow`, `src/termo/termo-board.tsx`). A Reanimated CSS transition moves the edge, the face, the letter and the line, 60 ms apart per tile. The line under or through a letter is always mounted, at opacity 0, so that it can fade in. Reduced motion takes the transitions out. The win's glow starts after the reveal (`EndingStage`'s `lead`).
3. **The line is a view, not `textDecoration`** (`src/ui/lined-letter.tsx`): Android cannot set its thickness, colour or offset.
4. **Its own well and layout** (`termo-well.tsx`, `layout.ts`): the site's measures as arithmetic. Every tile is 24 dp or more; a short screen scrolls. Quarteto drops the title, and its rules stay in the *Variante* sheet.
5. **`PlayPage` is the page under every game** (`src/play/play-page.tsx`): the desk, the top row and the title. `PlayFrame` keeps what a grid game adds, and Termo builds on the page alone.
6. **A screen reader hears a judged, waiting or empty row as one element.** The current row is five buttons. The caret's button starts with the row's name, and with *palavra N de M* in a variant.
7. **No worker.** The first draw builds the word set in 2.6 ms at the median and 4.9 ms at worst without a JIT, on a server; a later one costs less.

## Consequences

- `src/termo/` takes any `VariantBoard`, so the daily (#488) can draw with it. The daily still owes a retry of a held word: when the app becomes visible, and while it stays open.
- The app's bundle holds the free pool, as the site's `/modo-livre/termo` does, and never the answers: `check-bundle.mjs` and `T-WEB-S2012`.
- A loss goes straight to its card, and the finished boards are read there.
- Jest replaces Reanimated by a stub: tests pin which views carry which transition. Only a device shows it, and only a person can judge it (`docs/pending-fernando.md`).

## Rejected

- **A worker runtime:** an async job and one more engine on the worker, for a few milliseconds of work.
- **`textDecorationLine`:** fine on iOS, a hairline in the letter's colour on Android.
- **`BoardWell` and `PlayFrame` with more switches:** Termo would turn off the hint, the undo pair, the reset, the clock and the square board, one by one.
