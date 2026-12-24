# ADR-0163 — The reminder tick is a Vercel cron, and a missed hour is caught up

**Status:** Accepted — 2026-12-24 (issue #32)
**Supersedes in part:** [ADR-0064](./0064-streak-at-risk-is-a-derived-decision.md) decisions 6 (hour equality, per-channel ledger check) and 8 (GitHub Actions as the tick); [ADR-0068](./0068-the-dispatchers-operating-decisions.md) decision 5's "no catch-up pass exists" and its rejection of catch-up matching
**Amends:** ADR-0068 decision 4 (POST); [ADR-0083](./0083-the-email-hedge-is-a-second-arm-of-the-one-tick.md) decision 3 (how the email arm reaches a pruned player)
**Amended by:** [ADR-0170](./0170-native-push-is-two-more-transports-under-one-dispatcher.md) (#480) — decision 4: the push arm covers phones too, and "404/410 is dead" is now a rule per transport

## Context

The reminder was sent only when the player's habitual hour equalled the current São Paulo hour, on the assumption that GitHub's hourly schedule runs hourly. It does not: from 2026-08-23 to 2026-12-22 it ran in 4.7 distinct hours a day on average, so any given hour had a tick on 8% to 30% of days. ADR-0064 chose GitHub because Vercel Hobby allows a cron only once a day. The team is on Vercel Pro today, where a cron runs in its scheduled minute.

## Decision

1. **The tick is a Vercel cron**, `0 * * * *` on `/cron/notify` in `apps/api/vercel.json`, beside the publish cron and with the same `CRON_SECRET`. The route is `GET`, the verb Vercel cron sends.
2. **`streak-notify.yml` stays as backup and alarm**, at minute 17. Vercel neither retries a failed cron nor reports it; a red Actions run does.
3. **A missed hour is caught up**: a player is a candidate from their habitual hour to the end of the day (`habitual_hour <= hour`).
4. **One reminder per player and day, on either channel.** Any `notification_sends` row for the day blocks both arms. One exception: when a push claim finds no live endpoint (every one answered 404/410), the push arm hands that player to the email arm of the same tick, which ignores their push row. The claim itself stays.

## Rejected

- **Catch-up alone, on GitHub's schedule:** replayed over those days, a tick still comes in time on 84% of days for a 20h player, but 57% at 21h, 34% at 22h and 8% at 23h.
- **Vercel Schedules:** Beta. Vercel calls Cron Jobs legacy and will migrate them; move both crons together then.
- **An outside cron service:** a new account and a second copy of the secret.
- **Removing the workflow:** a misconfigured route would fail with nobody told.
- **A per-channel ledger check:** with two ticks an hour, push at 20:00 and push switched off at 20:05 would bring an email at 20:17.
- **Deleting the claim of a player with no live endpoint:** an account that keeps registering endpoints that answer 410 would be a candidate at every tick, and sends are serial.

## Consequences

- **Hourly crons need Vercel Pro.** On Hobby the `apps/api` deploy fails; go back to the workflow or to Schedules first.
- The alarm covers a failing route, not a silent scheduler: if Vercel's cron stops while the route is healthy, GitHub stays green and coverage falls back to the catch-up numbers above.
- Someone who turns reminders on after their habitual hour, without having played, gets one at the next tick.
- A push the 23:17 backup sends can arrive just after midnight, inside its one-hour TTL. ADR-0068 decision 5 calls that worse than none; it is accepted here because it needs a missed 23:00 tick.
- One reminder a day is a check before the send; the primary key is still per channel. Overlapping ticks with a channel switch between them could send two.
- A crash between the prune and the email arm costs that player the day's email.
