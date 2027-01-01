# ADR-0203 — The app signs in with a code sent by e-mail, and a link signs nobody else out

**Status:** Accepted — 2027-01-01 (issue #490)
**Depends on:** [ADR-0089](./0089-sign-in-with-google-links-an-id-and-an-identified-account-wins-the-merge.md), [ADR-0182](./0182-a-merge-drops-the-requesters-reminder-devices.md)
**Amends:** [ADR-0050](./0050-email-attach-magic-link-tokens-consents-and-the-lgpd-minimum.md) decisions 1 (a second way to confirm), 2 (codes share the table, and a claim keeps their row), 11 (the order of the limit, and a sweep), 12 (a mark of the address stays up to two hours), 13 (the revocation goes) and 14 (no switch-account step in the app); [ADR-0149](./0149-game-settings-follow-the-account-on-devices-that-opt-in.md), for the app only (signing out turns sync off); [ADR-0100](./0100-admins-and-superusers-are-attached-emails-in-admin-users.md)'s note on that revocation; [ADR-0068](./0068-the-dispatchers-operating-decisions.md) decision 4 and [ADR-0083](./0083-the-email-hedge-is-a-second-arm-of-the-one-tick.md) decision 2 (the sweep runs before the 503); [ADR-0009](./0009-account-merge-recomputes-from-the-union-of-completions.md), [ADR-0069](./0069-telemetry-is-five-server-anchored-events-over-a-hand-rolled-capture.md), [ADR-0089](./0089-sign-in-with-google-links-an-id-and-an-identified-account-wins-the-merge.md) decision 7 and [ADR-0182](./0182-a-merge-drops-the-requesters-reminder-devices.md) (one sentence each, in their headers); [ADR-0183](./0183-an-accounts-first-email-leaves-only-the-confirming-browser-signed-in.md)'s premise that after a merge only one browser stays signed in, and its "it is not built", for the app; [ADR-0166](./0166-two-carriers-for-one-session.md)'s switch-account step for the app; [ADR-0191](./0191-the-app-carries-its-session-in-the-transport-and-hoje-shows-only-the-servers-day.md) decision 3; [ADR-0196](./0196-deleting-the-account-inside-the-app.md) decisions 1, 4 and 6

## Context

The app needs the site's account. A magic link opens in the phone's browser, which holds another session, so the app would stay outside. A player also uses both, so signing in on one must not sign out the other.

## Decision

1. **A code belongs to the account that asked.** `POST /attach/request-code` sends it and `POST /attach/confirm-code` takes it with that account's bearer, so a forwarded e-mail opens nothing. Both take the bearer only: with a cookie, a script on the site could read the new token (ADR-0166 decision 2).
2. **Codes live in `attach_tokens`**, with one more column, `attempts_left` (null is a link). Links and codes share the limits, the cleanup and the consent rules. The hash is `sha256(userId:code)`. It does not resist brute force after a database leak, but a leaked code still needs the phone's bearer.
3. **Eight digits, 30 minutes, five guesses, three sends an hour** per account and per e-mail.
   - At most 15 guesses an hour against one e-mail: 0.13% in a whole year of trying, with 72 unwanted e-mails a day. Six digits would give 13%. No daily cap: it would let a stranger lock a player out for a day instead of an hour.
   - A guess is one `UPDATE`: the right code goes to 0, and every other live code of the account loses 1. 422 `wrong-code` says guesses remain, 410 that none do.
   - A send is written first, as a code with no guesses, then counted, and removed when it is over the limit. Sends at the same instant may refuse each other, which fails safe. A send that fails keeps its row, as for a link.
   - Deleting the account does not reset the limit: `user_id` becomes null and the address its SHA-256, in the statement that deletes the user. The same goes for what another account asked for that address, which then opens nothing. A merge does the same to the rows of the account that loses. The hourly `cron/notify` removes old rows.
4. **A confirmed link or code ends only the requester's sessions**, which the merge deletes with its devices (ADR-0100, ADR-0182). The other sessions of the account that wins stay. An account's first e-mail still ends the earlier ones (ADR-0183), and migration 0021 does that once for accounts that got theirs before that rule (Fernando, 2027-01-01). The migration ends sessions only: reminder devices stay.
5. **One confirm, two doors.** `completeAttach` runs what follows the claim for both. Each passes the token presented, and ADR-0183 decision 3 reads it just before the write.
6. **The app swaps its token alone**, in `session.ts`: it holds new requests, waits for those already out, confirms with the old bearer, saves the new token, then lets them go. Otherwise a finished game could land on the old account after the merge copied it. A sign-in, or one with no clear answer, gives the run its one mint back. A swap and a deletion refuse each other.
7. **_Sair neste celular_ needs an e-mail on the account**, or nothing would lead back to it. `DELETE /session/native` checks that and deletes the session in one statement. The app sends its finished games first, and stays signed in if one remains. The phone remembers a sign-out with no clear answer until the account answers again: if its session is found dead before that, it is wiped as by a clear one. A game finished since is never wiped. It goes to the next account, and the phone says it left the other.

## Rejected

- **Opening the link inside the app:** it needs the store accounts, and the link often opens on another device.
- **A second table for codes:** two ledgers for one limit.
- **Keeping the revocation:** a link opened on the site would sign the app out without a word.

## Consequences

- A link opened on a new device no longer ends a lost phone's session. _Remover e-mail_ and adding it again does, and Ajustes says so.
- Someone can talk a player into reading the code out. The e-mail says never to. This is the real cost of a code over a link, and a session opened that way also lasts until the e-mail is removed and added again.
- A stranger can still use up an e-mail's sends of the hour (ADR-0050 decision 11). Devices already signed in are not touched.
- A send written in the same instant as the deletion can keep its address until the hourly sweep.
- The site has no codes. A link still opens the account in the browser that confirms it.
