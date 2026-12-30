# ADR-0189 — Native Campo Minado taps one grid and lets the page scroll

**Status:** Accepted — 2026-12-25 (issue #485)
**Depends on:** [ADR-0136](./0136-campo-minado-free-play-screen.md), [ADR-0171](./0171-how-native-boards-are-drawn-touched-and-read-aloud.md), [ADR-0186](./0186-native-cruzadinha-types-with-its-own-keys.md)
**Amends:** [ADR-0171](./0171-how-native-boards-are-drawn-touched-and-read-aloud.md) decisions 2 and 4 (a gesture that only watches, not the pan, and the long press lives in it); [ADR-0174](./0174-native-sudoku-taps-cells-and-races-three-workers.md) decision 3 (a board with no stroke and many cells takes no `Pressable` per cell); [ADR-0136](./0136-campo-minado-free-play-screen.md) decision 5 and its rejected JavaScript sizing (in the app Especialista is always turned, on the board and on the card, and the size is arithmetic) and decision 6 (the app speaks the drawn row and column); [ADR-0150](./0150-free-play-campo-minado-keeps-a-best-time-per-level-and-offers-a-custom-size.md) decision 5 (the app lays the board out by arithmetic); [ADR-0173](./0173-native-free-play-generates-on-a-worker-runtime.md) decision 1 (this game deals on the JS thread); [ADR-0172](./0172-the-app-is-checked-as-a-release-build-on-both-platforms.md) decision 6 (*Partida de Campo Minado* joins the development screens); [ADR-0186](./0186-native-cruzadinha-types-with-its-own-keys.md) decision 2 (the end of a glide drops a key's tap too); [ADR-0078](./0078-the-free-play-wall-is-proved-on-the-runtime-module-graph.md) decision 1 and ADR-0171's consequence on `T-WEB-S1540` (the app's free play also writes `miolos-minesweeper`, the site's best times and last custom size)

## Context

Campo Minado has a tap, a long press and no stroke. Its cells never go under 24 dp, so Especialista is about 790 dp tall on a phone held upright: the page has to scroll from the board, and a wide *Personalizado* sideways too. The pan of ADR-0171 takes the touch at once, so nothing could scroll. A `Pressable` per cell, as in Sudoku, is 480 of them, and a held number has to sink its neighbours.

## Decision

1. **One Gesture Handler `Manual` gesture over the grid** (`src/play/use-cell-press.ts`, shared with the keys since #530). It never activates, so scroll views keep every touch. It follows the first finger by its touch id, sinks the cell under it, and acts on that cell on the lift. A timer of 350 ms marks the cell and spends the press; a finger that moves more than 10 dp spends it too.
2. **A scroll does nothing to the game.** A press during which `ScrollGrabs` moved (ADR-0186) opens and marks nothing. The board's sideways scroll counts there too, and so does the end of a glide. A scroll that starts after 350 ms keeps its mark, as on the site.
3. **Its own well** (`minefield-well.tsx`, `layout.ts`), because the board may outgrow the column. The floor is the site's: 25 dp a cell plus the card. The app is portrait, so Especialista is always turned, 16 across and 30 down.
4. **A cell is a flat view** with four opaque borders for the bevel. The open face keeps two transparent ones: after a border of one opaque colour, React Native 0.88 on Android draws the next bevel hollow. It takes primitive props, so a clock tick renders none and a move only what it changes.
5. **A screen reader hears the drawn row and column,** because it walks the screen. A double tap does what *Abrir | Bandeira* says, like a finger, where the site's keyboard and readers always open. The one action is named by the mark it will write, so a repeat changes nothing, and the cell is spoken again after each move. The card of a finished game says how it ended, in every game: the board is gone by then.
6. **No worker.** The first open on Especialista takes 1.1 ms at the median and 1.9 ms at worst without a JIT, on a server (n = 200).

## Consequences

- The frame draws a clock, hides the hint and the undo pair, and takes a game's own reset words, which are free play's: the daily (#488) has the clock and no reset at all (ADR-0138 decision 5).
- The stamp has the site's losing drop.
- The rules in the app speak of fingers only (`src/copy.ts`); the site's speak of mouse and keyboard.
- CI has no phone: the hold, stopping a gliding page with a finger, 480 cells on a slow Android and both screen readers are checked by a person (`docs/pending-fernando.md`).

## Rejected

- **`useBoardTouch` with a long press inside:** the page cannot scroll from the board.
- **A Gesture Handler tap:** it activates on the lift, and in 3.3 on Android that keeps the lift from the scroll views the finger moved. A page dragged from the board did not glide, and a wide board dragged past its edge stayed stretched and redrew without end. On iOS a second finger also changes its distance and its time limit.
- **A tap and a long-press gesture composed:** the two would have to agree on the finger, the slop and the scroll.
- **A board shrunk to the screen, or pinch to zoom:** cells under 24 dp, or one more gesture that fights the scroll (ADR-0136).
