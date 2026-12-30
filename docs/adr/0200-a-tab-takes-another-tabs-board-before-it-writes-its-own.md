# 0200. A tab takes another tab's board before it writes its own

- **Status:** Accepted
- **Date:** 2026-12-30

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
- One exception: a board that just finished here beats an unfinished stored
  one. The first finished record stays.
- Stored time never drops. A clock behind it jumps forward through `resume`
  with a floor, without a restore.
- A screen writes only what it has to say: a new board, or a later time on a
  stopped clock. Taking a board is never written back.

## Rejected

- **A revision or timestamp in the record.** The record schemas are strict, so a
  tab still running older code would read a new key as no record at all.
- **Merging boards cell by cell.** It cannot tell an erased cell from one never
  filled, and mistakes and hints do not merge.
- **Web Locks, BroadcastChannel or one playing tab.** A new platform port for a
  race of milliseconds.

## Consequences

- `localStorage` has no compare-and-set. Moves made in two tabs within the same
  instant can still lose one, a winning move included.
- A wrong tap still held, not yet counted, is dropped when a board is taken, as
  on a reload.
- A tab still running code from before this decision can write its old board,
  and a newer tab will take it.
- The hook queues no completion for a game it saw finished elsewhere. The sync
  queue may still post that record from both tabs; completions are write-once
  ([ADR-0026](./0026-completions-are-write-once-rows-on-time-is-derived.md)).
- The app has one instance and a no-op listener, so nothing changes there.
