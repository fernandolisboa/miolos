# ADR-0171 — How native boards are drawn, touched and read aloud

**Status:** Accepted — 2026-12-24 (issue #479)
**Depends on:** [ADR-0165](./0165-the-native-clients-are-expo-with-screens-written-for-native.md), [ADR-0167](./0167-the-shared-play-logic-is-a-package-behind-platform-ports.md)

## Context

The app draws its own boards. Binairo is the first, and the six games after it copy what it does: drawing, one finger painting many cells, a screen reader, haptics and saved settings.

## Decision

1. **Plain views, `Text` and `react-native-svg`.** No Skia: nothing measured asks for it.
2. **One pan gesture over the whole grid** (`useBoardTouch`): `minDistance: 0`, `disableReanimated: true`, and the cell under the finger found by arithmetic (`squareGrid`) on the JS thread, where the paint is React state anyway. The stroke rules are the site's (`play/stroke-tracker`).
3. **It follows one touch id.** Other fingers are ignored until that one lifts.
4. **No long press yet**: Binairo has none. #485 adds a timer of 350 ms with 10 dp of slop inside `useBoardTouch`, never a second detector.
5. **Each cell is one accessible button** (`cellAccess`) with its own actions, such as *0*, *1* and *apagar*. A double tap reaches Android as the `activate` action and iOS as `onAccessibilityTap`, so each platform gets only its own.

## Consequences

- Only the cells whose props change render again while a finger paints (`T-MOB-S282`); a cell takes primitive props and stable callbacks.
- Settings and records are stored with `expo-sqlite/kv-store`, which is synchronous like the port, behind a read cache that changes only after a write succeeds. SQLite keeps its defaults (rollback journal, `synchronous=FULL`). #488 writes on every move, so it reads the write cost row on *Motor* first.
- Haptics reinforce and never carry state: a tick when a cell changes, a stronger one on a counted mistake and on a win. Android uses view haptics, so the app still asks for no `VIBRATE` permission.
- A board later games cannot lay out as a square grid passes its own `cellAt` and `cellBox`.
- CI has no phone: smoothness, TalkBack, VoiceOver and the feel of the haptics are checked by a person (`docs/pending-fernando.md`).

## Rejected

- **A gesture or a `Pressable` per cell:** a stroke that crosses cells would need them to hand the finger to each other.
- **Skia or a canvas:** one more native library, and the screen reader would need a second layer of views over it.
- **Painting on the UI thread with Reanimated:** the game state lives in React, so every paint would cross back.
- **MMKV:** it brings `react-native-nitro-modules` for a speed nothing measured asks for. **Async storage** does not fit the synchronous port.
