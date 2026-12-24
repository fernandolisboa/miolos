# ADR-0184 — The Sudoku carver trusts the ladder for uniqueness

**Status:** Accepted — 2026-12-24 (issue #482)
**Amends:** [ADR-0130](./0130-sudoku-variants-are-layouts-of-units.md) decision 2 (`search` is no longer on the generator's hot path, so it uses the shared mask helpers)
**Depends on:** [ADR-0023](./0023-proved-not-sampled-property-testing.md), [ADR-0099](./0099-the-sudoku-hint-reveals-the-next-logical-step.md)

## Context

A Difícil Sudoku takes about 65 tries, and each try asks 81 times whether a clue can go. In the app that is a wait of 0.8 to 4.3 s at the median and up to 17 s (CI devices, #479). 70% of the time went to a search that counts solutions. Puzzles must not change for a seed.

## Decision

1. **`carve` does not count solutions.** Every ladder technique is sound, so a grid the ladder finishes has exactly one solution, and a grid with two is never finished. Both a failed count and an unfinished ladder put the clue back, so the count decided nothing.
2. **The check stops when the emptied cell is written back** (`regains`). The grid is then the previous one, which already passed. This needs a grid with more clues to be never harder: when more is known, each pattern still applies, or part of it became a single and the rest is a smaller pattern of the same or a lower tier. A new technique must keep both properties, soundness and this one, or `carve` needs the full check back.
3. **The ladder keeps, for each unit, where each digit can go**, and rebuilds only the units a change touched. Techniques run in the same order on the same cells, so the grade and the hint's step do not move.

## Consequences

- Puzzles are the same for every seed and variant: hashes in `golden.test.ts`, taken before the change, and a comparison of the old and new engines in the PR.
- `grade.test.ts` checks `regains` against the count and the full grade, on carves of all three variants at every tier.
- `validateSudoku` still counts solutions and runs before a daily is stored (`apps/api/src/publishing/service.ts`), so a published puzzle is checked by a second method.
- Difícil under `node --jitless`, which is close to Hermes: about 2.5 times faster at the median. The site's free play and the daily job gain too.

## Rejected

- **Counting only when the ladder stalls:** it never changes the answer.
- **A cheap test before the ladder** (a swap of two digits, or a search with a node limit): 20% faster still, for a third method to keep correct.
- **Two workers racing:** twice the battery for the same puzzle.
