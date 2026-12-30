# ADR-0200 — A tab takes another tab's board before it writes its own

**Status:** Accepted — 2026-12-30 (issue #551)
**Amends:** [ADR-0126](./0126-undo-steps-back-one-gesture-in-memory-never-past-a-hint.md) decision 4 (`restore` also runs mid-game); [ADR-0118](./0118-a-game-that-just-ended-presses-or-runs-the-stamps-ink.md) decision 2 (a finish taken from another tab stays calm).

## Context

A daily open in two tabs shares one stored record. Each tab held its own board
and wrote it whole, so the last write erased the other tab's moves. A plain
switch was enough: the returning tab resumed its clock and wrote.

## Decision

- Each screen remembers the last **board** it read or wrote: the record without
  `elapsedMs`, `pendingSync` and `syncOutcome`.
- A stored board it has not seen was written by someone else, and is newer. The
  screen takes it with the `restore` action, which clears undo, and does not
  write over it. It looks on the storage event, on return and before each write.
  A move made here on the old board is dropped.
- One exception: a board that just finished here beats an unfinished stored
  one. The first finished record stays.
- A finish taken from another tab plays no win or loss animation here.
- Stored time never drops. A clock behind it jumps forward through `resume`
  with a floor, without a restore.
- A screen writes only what it has to say: a new board, or a later time on a
  stopped clock. Taking a board is not written back.

## Rejected

- **A revision or timestamp in the record.** The record schemas are strict, so a
  tab still running older code would read a new key as no record at all.
- **Merging boards cell by cell.** It cannot tell an erased cell from one never
  filled, and mistakes and hints do not merge.
- **Web Locks, BroadcastChannel or one playing tab.** A new platform port for a
  race of milliseconds.

## Consequences

- `restore` now runs on a board in play. State a reducer keeps outside the
  record must survive it or be reset there. Termo's word in flight goes back to
  the draft, or is dropped if the taken rows already hold it, and its late
  verdict is ignored.
- `localStorage` has no compare-and-set. Moves made in two tabs within the same
  instant can still lose one, a winning move included.
- A wrong tap still held, not yet counted, is dropped when a board is taken, as
  on a reload.
- A tab still running code from before this decision can write its old board,
  and a newer tab will take it.
- The hook queues no completion for a game it saw finished elsewhere. The sync
  queue may still post that record from both tabs; completions are write-once
  ([ADR-0026](./0026-completions-are-write-once-rows-on-time-is-derived.md)).
- The app shares the hook but has one instance and a no-op listener, so no one
  else writes its records. It only writes less often.
