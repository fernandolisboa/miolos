# ADR-0195 — Settings writes merge on the server, and an app resyncs without a page load

**Status:** Accepted — 2026-12-26 (issue #492)
**Depends on:** [ADR-0165](./0165-the-native-clients-are-expo-with-screens-written-for-native.md), [ADR-0168](./0168-contracts-only-grow-once-apps-are-installed.md)
**Amends:** [ADR-0149](./0149-game-settings-follow-the-account-on-devices-that-opt-in.md) decision 2 (_"replace the whole copy"_), decision 3 (_"A failed first read starts nothing"_), and its consequence that an older build drops a newer key from the copy it sends

## Context

A device sends every setting it knows. The site and the API deploy together, so a stale tab lasted minutes. An installed app can be months old: each write from it would erase the settings of every game it has never heard of, for all of the player's devices.

ADR-0149 also leans on the page load: the next one reads the account again and sends what is pending. An app stays open for days, and it often starts with no network. With the old rule, a change made then was not marked as pending, and the next start put the account's copy back over it.

## Decision

1. **`POST /account/game-settings` merges.** The server keeps every key the request does not name, group by group, and the request wins on the keys it does name. A value against a group is a replacement. The server stays blind to setting names.
2. **The merge lives in `apps/api/src/account/merge-game-settings.ts`,** not in `packages/core`: no client needs it.
3. **A write cannot lose another one.** neon-http has no transaction, so the `UPDATE` names the copy it merged with, as the raw column, and writes nothing if that changed meanwhile. It then reads and merges again, three tries in all, and answers 500 after that, which leaves the change pending on the device. A user who no longer exists is not tried again.
4. **When the merged copy breaks the bounds of `gameSettingsPayloadSchema`, the request is stored alone.** A stored copy that breaks them counts as none, as it already did for a read.
5. **A device that has synced before keeps listening after a failed read,** so a change made with no network is pending and goes up later. Only a device that has just turned sync on, and has not had its first answer, still waits: its copy must not cover an account it never saw. That fact lives in memory, not in storage.
6. **`resyncSettings()` is the app's page load.** The app calls it when it comes to the front and when the network returns. It joins a first read that is still out; otherwise it stops the run and starts another, which sends what is pending or else reads the account.

## Consequences

- No client can remove a key from the account's copy. A retired setting stays until the copy outgrows its bounds or the account is deleted.
- Decision 4 loses what the request did not name. Today's settings are far from both limits.
- A pending device still sends its whole copy, so after some time offline it can cover a newer change that another device made to another switch. ADR-0149 accepted that; now it also holds after a failed read.
- A player who turns sync on, whose first read fails, and who then opens the app again (on the site, reloads the page) and has that read fail too, counts as a device that has synced. A change made then goes up and covers the account's copy.
- The request and the response did not change, so no installed app needs a release.

## Rejected

- **The app sends back the keys it does not know:** each release would have to get it right, and one that does not cannot be fixed.
- **`jsonb ||` in one statement:** it merges the top level only, and every game sits under `games`.
- **A third stored field, "has synced":** one more state to keep right for a case that needs two failed first reads in a row, across a restart.
