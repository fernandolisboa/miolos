# ADR-0182 — A merge drops the requester's reminder devices, and the browser registers again

**Status:** Accepted — 2026-12-24 (issue #503)
**Amended by:** [ADR-0203](./0203-the-app-signs-in-with-a-code-and-a-link-signs-nobody-else-out.md) (#490) — the Consequences: a later merge no longer revokes the session of a borrowed browser, so the session and the reminder both stay there until the e-mail is removed and added again
**Depends on:** [ADR-0050](./0050-email-attach-magic-link-tokens-consents-and-the-lgpd-minimum.md), [ADR-0089](./0089-sign-in-with-google-links-an-id-and-an-identified-account-wins-the-merge.md)
**Amends:** [ADR-0064](./0064-streak-at-risk-is-a-derived-decision.md) decision 2 (_"NOT revoked on merge"_) and [ADR-0170](./0170-native-push-is-two-more-transports-under-one-dispatcher.md) decision 7 (_"a merge moves tokens"_), for a merge that names an account to drop; [ADR-0049](./0049-account-merge-one-pure-function-one-idempotent-operation.md) decision 1 and ADR-0089 decision 3 (the variant now covers more than sessions) and ADR-0089's consequence that an anonymous device's subscription follows it into the Google account.

## Context

A stranger with an anonymous account could register their own browser or phone for the reminder, then ask for a magic link to a player's email. If the player confirmed, the merge deleted the stranger's sessions but moved their devices to the player's account. The stranger then got the player's reminder (the streak, and that they had not played yet), the player could not see or remove that device, and while its row lived the player got no reminder email. A planted anonymous session gave the same result through a Google sign-in.

The server cannot tell the stranger's device from the player's own: both are rows of the anonymous account.

## Decision

1. **What the merge drops, it drops whole.** `mergeAccounts`' `dropSessionsOf` is now `dropDevicesOf`: it deletes the loser's `sessions`, `push_subscriptions` and `native_push_tokens`. Both flows that merge accounts use it, so no reminder device moves between accounts today. Without the argument all three still move.
2. **The browser that signed in registers again.** After a confirmed link, and after a Google sign-in that answers `ok` or `switched`, the site posts the subscription this browser already holds (`restoreSubscription`, `apps/web/src/push/subscribe.ts`). It runs under the new session, so only a browser the player signed in on can do it. It never asks for permission and never creates a subscription.
3. **If the server fails to store it twice, the browser drops it**, as a failed switch-on does, instead of showing on with nothing behind it. An Ajustes page already open keeps reading on until it is loaded again.
4. **The app does the same** when it registers its token after an account switch (#493).

## Rejected

- **Keep moving the devices and show them in Ajustes:** the leak happens before anyone looks.
- **Move only the device that confirms:** the confirm would have to carry an endpoint or a token, and the browser can already send it one request later.
- **Post the subscription on every visit to Ajustes:** it would turn the reminder back on for a player whose switch-off left a stranded subscription (ADR-0081 decision 3).

## Consequences

- A browser that asked for the link but did not open it is signed out by the merge, as before, and now also stops getting the reminder. Its Ajustes still reads on, because the switch shows the browser's state (ADR-0081 decision 2). Signing in there registers it again; so does switching off and on.
- A browser that opens a link or signs in with Google while its reminder was on for another account moves its reminder to the account it is on now.
- Signing in on a borrowed browser that has the reminder on moves that reminder to the player, and it outlives the session if a later merge revokes it. The merge does not delete the winner's devices: that would silently turn off the reminder on every other device the player has.
- An account that already holds 10 subscriptions refuses the new one, and the browser drops it.
- A subscription stranded by a failed switch-off (ADR-0081 decision 3) is turned back on by these two sign-ins. Accepted: Ajustes already shows it as on, and a sign-in is rare where a visit to Ajustes is not.
- Registering again is a new row: `created_at` is the time of the merge, and `notification_opt_in` fires once more for that player.
- Rows moved by merges before this change stay where they are: nothing marks them.
