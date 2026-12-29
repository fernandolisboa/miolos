# ADR-0197 — Hoje shows no guessed streak, no past day, and no onboarding card after a finished daily

**Status:** Accepted — 2026-12-29 (issue #538)
**Depends on:** [ADR-0004](./0004-no-unpublished-puzzle-reaches-the-client.md), [ADR-0191](./0191-the-app-carries-its-session-in-the-transport-and-hoje-shows-only-the-servers-day.md)
**Amends:** [ADR-0048](./0048-the-streak-is-a-client-fetched-server-computed-value.md) decision 4; [ADR-0060](./0060-the-day-payload-is-server-truth-and-the-device-may-only-add-to-it.md) consequence (d); [ADR-0061](./0061-onboarding-seen-is-a-users-timestamp-merged-earliest-wins.md) decision 3; [ADR-0157](./0157-feitos-hoje-settles-before-first-paint-and-never-moves-after.md) decision 2

## Context

The site drew a streak of 0 while `/streak` was loading or failing. A tab left open past midnight kept yesterday's cards, although `/day` already answered the new date. The onboarding card stayed after several finished games.

## Decision

1. **No number until the server answers**, on the site as in the app (ADR-0191). The unknown stamp keeps its box and is hidden from assistive technology. A 0 the server answered is shown.
2. **A later `/day` date renders the page again.** `HubNewDay` calls `router.refresh()` once for each later date. The server stays the only source of the date: the client clock is not read, and no puzzle of another day is fetched. The board and the streak are keyed by the date, so the new day has its own *Feitos hoje* partition and reads the streak again.
3. **A finished game on the device acknowledges the onboarding card.** While the server says the card is owed, a concluded play record hides it and posts the same `/onboarding/seen` as *Entendi*. `users.onboarding_seen_at` stays the one source of truth: the record only triggers the write, and storage is read only while the card is owed. The site and the app share the rule (`useOnboarding`).

## Consequences

- `apps/web/app/hub-new-day.tsx` reads the day store outside `day-state.ts`. Only Hoje mounts it; archive and free play still never read the day.
- If the web server's clock is still on the old day when the page renders again, the page waits for the next date change or a reload.
- A failed `/onboarding/seen` is sent again on a later visit, while the record is still on the device.
- Play records belong to the device, not the account: another account on the same device that never saw the card is stamped as seen.
- A late game from the Arquivo counts too: it is a finished record. Free play writes none.

## Rejected

- **A midnight timer:** it trusts the client clock.
- **A retry until the server renders the new day:** a loop for a rare case, the web server's clock behind by more than a round trip.
- **Hiding the card from the device record alone:** a second source of truth, lost on merge (ADR-0061).
- **Caching the last streak on the device:** ADR-0048 refused it.
