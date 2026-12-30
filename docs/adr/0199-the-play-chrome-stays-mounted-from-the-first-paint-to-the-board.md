# ADR-0199 — The play chrome stays mounted from the first paint to the board

**Status:** Accepted — 2026-12-30 (issue #550)
**Depends on:** [ADR-0004](./0004-no-unpublished-puzzle-reaches-the-client.md)
**Amends:** [ADR-0093](./0093-the-daily-and-archive-ladders-are-shared.md) decisions 1 and 2 (the shells take no `skeleton` node; `view` draws the waiting state); [ADR-0077](./0077-the-play-screen-chrome-is-one-component.md) (a skeleton is no longer a composition of its own); [ADR-0120](./0120-a-win-glows-across-the-board-before-the-result.md) decision 1 (`EndingStage` also wraps the waiting state)

## Context

On a slow phone, LCP on a play page was 3.5 to 3.8 s against an FCP near 1 s. The waiting tree and the board tree had different component types, so React dropped the server's `<h1>` and mounted another. The display font had loaded by then, so the new title was larger and counted as a new largest paint.

## Decision

1. **One chrome, two states.** Each daily `PlayView` draws both, choosing by `state.hydrated`. `DailyScreen` and `ArchiveScreen` render it inside `EndingStage` while waiting too. Termo does the same through `TermoPage`, and its key listener mounts with the board.
2. **In free play the board's state moves up, not the chrome down.** `boardHost` (`free-play/hosted-board.tsx`) runs a game's board hook in a memoized component that renders nothing and hands the result up in a layout effect. It sits beside `FreeBoardFrame` (`free-play/board-frame.tsx`, the ending, the chrome and the board, error card or placeholder), so the state outlives the ending. Free Campo Minado already had one chrome, and free Termo keeps its own frame. The result is matched on the puzzle object: a level change keeps `run`, so seed and run can repeat. With no match there is no board.
3. **No route `loading.tsx`.** On a hard load it brings the title swap back. Hoje marks the tapped link with `useLinkStatus` instead (`hub/opening.tsx`).

## Consequences

- On a level change the chrome stays, so focus stays on the control used. A variant chosen with the arrow keys no longer closes its menu by remounting it.
- The screen is one commit behind a board hook.
- A skeleton can only be seen in the server markup, so a test reads it with `renderToString`.
- A switch that loads a chunk or another board component (Cores, Dueto, Quarteto) still remounts, and only after a tap.
- The app is not changed: it has no `<h1>` and loads no route over the network.

## Rejected

- **A route `loading.tsx` with the game's skeleton:** see decision 3.
- **A fallback font matched to the display font:** it depends on the fonts each phone has.
- **Free-play board hooks above the chrome:** every board hook, shared with the app, would have to accept "no puzzle yet".
