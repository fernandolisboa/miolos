# ADR-0198 — A full grid that is wrong says so, by the meter's count and after a second

**Status:** Accepted — 2026-12-30 (issue #544)
**Depends on:** [ADR-0032](./0032-a-nonogram-is-finished-when-the-picture-is-painted.md), [ADR-0037](./0037-the-nonogram-board-is-a-three-state-brush-board.md), [ADR-0103](./0103-boards-size-from-the-space-they-have-not-from-fixed-cells.md), [ADR-0128](./0128-the-three-mistake-limit-is-a-local-opt-in-challenge.md)
**Amends:** [ADR-0037](./0037-the-nonogram-board-is-a-three-state-brush-board.md) decision 5 (a full, wrong picture says so once, for the whole board); [ADR-0113](./0113-the-hint-reason-shows-in-a-card-on-the-hinted-cell.md) decision 6 (one column reserves 8px again, for this line only; the hint still reserves nothing); [ADR-0077](./0077-the-play-screen-chrome-is-one-component.md) (one more data readout, `fullButWrong`, and no new stateful child)
**Amended by:** [ADR-0202](./0202-reading-text-follows-the-readers-size.md) (#553) — decision 6: the slot's height follows the reader's text size.

## Context

A full grid with a mistake gave no sign: the meter read "81 de 81" and nothing happened. The player thought the game was stuck, and a screen reader heard nothing.

## Decision

1. **One fact about the whole board.** "Tudo preenchido, mas tem algo fora do lugar." never says where or how many. The missing ending already tells it, so it is no solution oracle (ADR-0032 and ADR-0037, decision 5). Sudoku, Binairo, Cruzadinha, Rainhas, Nonogram and Cores; daily, archive and free play; site and app. Termo and Campo Minado have their own endings.
2. **Full means the progress meter reached its total.** Every cell for Sudoku and Binairo, every letter for Cruzadinha, painted cells or queens at or past the target for the others. A Nonogram with no known solution is never full, since it cannot be judged.
3. **It waits one second on the same entries** (`useFullButWrong`, `play/full-grid.ts`). Tap cycles, the double tap of *Número fixo* and a drag pass through wrong values on the way to a right one. Any edit takes the line away at once, undo and redo included, and it returns a second later if the grid is still full and wrong. The clock and the caret are not edits.
4. **Never while the three-mistake limit has frozen the board.** That line wins.
5. **`useBoardEdits` takes `full` as a required argument,** so a new grid game cannot forget it.
6. **It sits under the board, above the controls,** in a slot that is always there, so the board never moves: 8px in one column, where the text also uses the gap above the controls, and 0 in two, where it uses the page's padding. In the app the slot grows with the system's text size: 8px at 1x, 28px at 2x. Speech: the site's one polite region, with the visible line hidden from it; an announcement in the app, where the line also stays readable.

## Consequences

- Where height is the limit a phone board loses at most 8px at the default text size, and more in the app with larger text.
- In the app the announcement may cut a long Cruzadinha clue short while it is being read; accepted.
- A player who rests over a second on a wrong value sees the line. It is true at that moment.
- `/` carries the sentence with every other message, about 0.1 KB.

## Rejected

- **"Every cell decided" for Nonogram and Rainhas:** a ✕ is notation, so players who place none would never see it.
- **Showing it at once:** it flashes in the middle of a tap cycle.
- **Waiting for ADR-0128's held tap to settle:** a held tap settles only on a move elsewhere, so a wrong last tap would never show it.
- **The hint's slot:** it would take the hint away exactly when it is needed.
