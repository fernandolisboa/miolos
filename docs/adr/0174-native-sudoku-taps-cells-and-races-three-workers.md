# ADR-0174 — Native Sudoku taps its cells and races three workers

**Status:** Accepted — 2026-12-24 (issue #482)
**Depends on:** [ADR-0171](./0171-how-native-boards-are-drawn-touched-and-read-aloud.md), [ADR-0173](./0173-native-free-play-generates-on-a-worker-runtime.md), [ADR-0184](./0184-the-sudoku-carver-trusts-the-ladder-for-uniqueness.md)
**Amends:** [ADR-0171](./0171-how-native-boards-are-drawn-touched-and-read-aloud.md) decisions 2 and 5, and its rejected `Pressable` per cell (a board with no stroke uses one); [ADR-0173](./0173-native-free-play-generates-on-a-worker-runtime.md) decision 1 (three runtimes, not one), its open point on the wait and what *Motor* checks (Sudoku beside Binairo); [ADR-0131](./0131-sudoku-free-play-offers-diagonal-and-formas.md) decision 1 (`off-thread.ts` imports the variant engine too) and who imports `sudoku/hint`; [ADR-0172](./0172-the-app-is-checked-as-a-release-build-on-both-platforms.md) decision 6 (*Partida de Sudoku* joins the development screens)
**Amended by:** [ADR-0189](./0189-native-campo-minado-taps-one-grid-and-lets-the-page-scroll.md) (#485) — decision 3: Campo Minado has no stroke either, but one tap gesture over up to 480 cells instead of a `Pressable` each.

## Context

Difícil takes about 0.8 s at the median on both CI devices, but one puzzle in about ten takes 5 to 11 s, and a phone may be four times slower (a guess). A running worker job cannot be cancelled, so a player who leaves Difícil for Leve would wait for the puzzle they no longer want. Sudoku is also the first native board with no stroke: a cell is selected, then a key writes.

## Decision

1. **A puzzle is built in turns of 8 attempts.** The engine tries again and again until a grid meets the level. A turn that finds nothing returns `null` and the next one takes the next seed; the total stays the site's 3 × 1200 attempts. For Clássico and Diagonal the attempts are independent. A Formas turn starts on a new map, so a turn is never shorter than the 8 failures the engine allows a map (`FAILURES_PER_MAP`).
2. **Three runtimes race, each on its own seeds, and the first puzzle wins.** The losers finish their turn and stop, and so does a request the player no longer wants: a newer one, or leaving the screen, replaces it. A runtime never holds a second turn in its queue, so passing over several levels costs one turn, not one each. Binairo uses the first runtime.
3. **A Sudoku cell is a `Pressable`,** with a hit slop of half the gap. The page scrolls from the board, and a screen reader's double tap needs no code of ours. The pan gesture of ADR-0171 stays for the games that paint.
4. **Accessibility actions write and never toggle** (`useCellWriters` in `packages/play/src/sudoku/`): the digits *1* to *9*, as notes while *Rascunho* is on, and *apagar*. A given has none.
5. **The free-play board hook is shared.** `useFreeSudokuBoard` serves the site and the app and is the one free-play module that imports `sudoku/hint` as a value.

## Consequences

- The engine and the site do not change: a turn is `generateSudokuVariant` with `maxAttempts: 8`. A free puzzle no longer comes from the first seed drawn, which nothing records.
- On a server without a JIT a Difícil turn takes 0.14 to 0.24 s on average and 0.6 s at most (Formas). That is the longest a new level waits for an old one, so about 2.4 s on a phone four times slower. Three runtimes cut the wait itself to about a third.
- Measured on the Android emulator (`Mobile` run 51630906263): Difícil through the workers takes 0.6 s at the median and 3.9 s at worst (n = 9), against 6.2 s at worst on the JS thread (n = 8); the longest stop of the screen was 24 ms, the start of the workers included.
- Three workers use up to three cores for as long as a hard puzzle takes, and their runtimes are kept once made.
- *Motor* fails if either game blocks the JS thread for more than 10% of its own generation time (50 Binairo, 5 Sudoku difícil), and times the wait the player has beside the engine's own time.
- No device flow covers the double tap of *Número fixo*: Maestro parted the two taps by 265 ms on a CI emulator that passed and by more than 300 ms on one that failed. `T-MOB-S670` covers it on a fixed clock, and the phone check in the ledger covers a real finger.
- The cell looks, spoken labels, highlight rules and key labels are shared functions in `packages/play/src/sudoku/`. Widths, gaps and borders are written again for native in `apps/mobile/src/sudoku/geometry.ts`.
- `/sudoku` grows by 0.3 KB (44.3 of 53) from the shared cell and key functions.

## Rejected

- **One runtime with turns:** it solves the change of level, not the long wait.
- **Easier Difícil puzzles in the app, or a stock of ready ones:** the first makes two games out of one level, the second is content to ship and to keep.
- **The pan gesture for Sudoku:** it takes the page's scroll from the board, and there is no stroke to follow.
