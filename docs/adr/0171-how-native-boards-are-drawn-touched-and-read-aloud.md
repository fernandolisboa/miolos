# ADR-0171 — How native boards are drawn, touched and read aloud

**Status:** Accepted — 2026-12-24 (issue #479)
**Amended by:** [ADR-0191](./0191-the-app-carries-its-session-in-the-transport-and-hoje-shows-only-the-servers-day.md) (#488) — `isOnline` and the `online` event are real in the app, and Hoje replaces the placeholder at `/`.
**Depends on:** [ADR-0165](./0165-the-native-clients-are-expo-with-screens-written-for-native.md), [ADR-0167](./0167-the-shared-play-logic-is-a-package-behind-platform-ports.md)
**Amends:** [ADR-0046](./0046-free-play-routes-levels-and-the-ephemeral-session.md) decision 3 (where a native seed comes from); [ADR-0078](./0078-the-free-play-wall-is-proved-on-the-runtime-module-graph.md) decision 1 (the free-play proof covers the app); [ADR-0113](./0113-the-hint-reason-shows-in-a-card-on-the-hinted-cell.md) (`hint-card-place.ts` and `hint-readout.ts` move to `packages/play`); [ADR-0167](./0167-the-shared-play-logic-is-a-package-behind-platform-ports.md) decision 1 ("pointer code stays in the app" means the event wiring; the stroke rules are shared)
**Amended by:** [ADR-0174](./0174-native-sudoku-taps-cells-and-races-three-workers.md) (#482) — decisions 2 and 5: a board with no stroke uses a `Pressable` per cell, so its page scrolls from the board.
**Amended by:** [ADR-0186](./0186-native-cruzadinha-types-with-its-own-keys.md) (#486) — decision 5: a block of the Cruzadinha is not a button, and its letter cells have no write actions (the keys write); the cell type consequence: its letters reach 32 px.
**Amended by:** [ADR-0189](./0189-native-campo-minado-taps-one-grid-and-lets-the-page-scroll.md) (#485) — decisions 2 and 4: Campo Minado's board is one gesture that only watches the finger, with the 350 ms timer inside it, not `useBoardTouch`, so the page scrolls from it; the storage consequence: free play also writes Campo Minado's best times and last custom size.
**Amended by:** [ADR-0190](./0190-native-termo-judges-a-row-in-place-and-draws-its-words-on-the-js-thread.md) (#487) — decision 5: a Termo row that takes no touch is one element, not five buttons; the cell type consequence: its letters reach 34 dp, in the same 20 px cut.

## Context

The app draws its own boards. Binairo is the first, and the six games after it copy what it does: drawing, one finger painting many cells, a screen reader, haptics and saved settings.

## Decision

1. **Plain views, `Text` and `react-native-svg`.** No Skia: nothing measured asks for it.
2. **One pan gesture over the whole grid** (`useBoardTouch`): `minDistance: 0`, `disableReanimated: true`, and the cell under the finger found by arithmetic (`squareGrid`) on the JS thread, where the paint is React state anyway. The stroke rules are the site's (`play/stroke-tracker`), and the cells on the line between two touch reports are painted too, because a busy phone reports few of them.
3. **It follows one touch id.** Other fingers are ignored until that one lifts.
4. **No long press yet**: Binairo has none. #485 adds a timer of 350 ms with 10 dp of slop inside `useBoardTouch`, never a second detector.
5. **Each cell is one accessible button** (`cellAccess`) with its own actions, such as *0*, *1* and *apagar*. A double tap reaches Android as the `activate` action and iOS as `onAccessibilityTap`, so each platform gets only its own. A named value writes and never toggles, so a repeated action changes nothing.
6. **Free play draws its seed from `Math.random`.** Hermes has no `crypto`, and a free seed is neither secret nor recorded, so `expo-crypto` would be a native module for nothing.

## Consequences

- Only the cells whose props change render again while a finger paints (`T-MOB-S282`); a cell takes primitive props and stable callbacks. The frame's fixed parts (back link, level chips, controls row, digit buttons) are memoised and stay still from the second cell on (`T-MOB-S282a`): 43 components render per cell, 167 before, counted on React's fiber tree in that test.
- The win glow starts at the last cell the finger painted in the current stroke, else the selected one, and is fixed when it starts (`useWinWave`).
- iOS goes back only from the screen's edge (`fullScreenGestureEnabled: false`): free play saves nothing, and iOS 26 would take a stray swipe anywhere as *back*.
- `T-WEB-S1540` proves the app's free play has no network or storage I/O beyond the settings, as the web's proof does.
- Cell digits scale from 14 to 28 px and all use the 20 px optical cut on purpose: a cut per size would add fonts for a difference nobody sees.
- Settings and records are stored with `expo-sqlite/kv-store`, which is synchronous like the port, behind a read cache that changes only after a write succeeds. SQLite keeps its defaults (rollback journal, `synchronous=FULL`). #488 writes on every move, so it reads the write cost row on *Motor* first.
- Haptics reinforce and never carry state: a tick when a cell changes, a stronger one on a counted mistake and on a win. Android uses view haptics, so the app still asks for no `VIBRATE` permission. *Vibração* in Ajustes turns them off (#492): on by default, under `miolos-haptics`, for this phone only, and never part of the settings that sync.
- On iOS a frozen board fades but keeps its colour: React Native draws `grayscale` there only behind an experimental flag (`enableSwiftUIBasedFilters`), which stays off. Android matches the site.
- A board later games cannot lay out as a square grid passes its own `cellAt` and `cellBox`.
- CI has no phone: smoothness, TalkBack, VoiceOver and the feel of the haptics are checked by a person (`docs/pending-fernando.md`).

## Rejected

- **A gesture or a `Pressable` per cell:** a stroke that crosses cells would need them to hand the finger to each other.
- **Skia or a canvas:** one more native library, and the screen reader would need a second layer of views over it.
- **Painting on the UI thread with Reanimated:** the game state lives in React, so every paint would cross back.
- **MMKV:** it brings `react-native-nitro-modules` for a speed nothing measured asks for. **Async storage** does not fit the synchronous port.
