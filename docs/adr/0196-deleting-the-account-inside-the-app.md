# ADR-0196 — Deleting the account inside the app ends the session first, then forgets the player's games

**Status:** Accepted — 2026-12-26 (issue #492)
**Amended by:** [ADR-0203](./0203-the-app-signs-in-with-a-code-and-a-link-signs-nobody-else-out.md) (#490) — decision 1: `signOutHere` is a second way out, with the same wipe; decision 4: a sign-in also starts a new epoch, and requests wait for it instead of being dropped; decision 6: `gone` also when the phone had replaced a dead token, in this run or in an earlier one, which closes the debt in the Consequences
**Depends on:** [ADR-0050](./0050-email-attach-magic-link-tokens-consents-and-the-lgpd-minimum.md) decision 12, [ADR-0060](./0060-the-day-payload-is-server-truth-and-the-device-may-only-add-to-it.md), [ADR-0166](./0166-two-carriers-for-one-session.md), [ADR-0183](./0183-an-accounts-first-email-leaves-only-the-confirming-browser-signed-in.md)
**Amends:** [ADR-0191](./0191-the-app-carries-its-session-in-the-transport-and-hoje-shows-only-the-servers-day.md) decision 3: a deletion is a third case in which the app starts a new account, so a run mints at most once per account, and while one is running a refused token is not replaced; [ADR-0149](./0149-game-settings-follow-the-account-on-devices-that-opt-in.md)'s consequence on a deletion made elsewhere, for the app: `gone` turns sync off

## Context

On the site a deletion clears the cookie, and the next page load starts over. The app has no page load: the token, a queue of finished games, the day, the streak and every request already sent are alive in memory at that moment. The transport also answers a dead token with a new account and sends the request again. For a deletion that is wrong twice: it would delete an account the player never saw, or give the deleted account's games to the next one.

## Decision

1. **`deleteAccountHere` (`apps/mobile/src/account/end-account.ts`) is the only way out.** It has three outcomes: `deleted`, `gone` and `failed`. A `failed` changes nothing on the phone.
2. **While it runs, no refused token is replaced** (`endingSession`). The deletion is never sent again on another account, and a finished game refused in that moment is not moved.
3. **After the server confirms, one synchronous step ends the account here:** settings sync off, the completion queue emptied, the stored data wiped, the day back to waiting, the token dropped. Then the Keychain item is deleted. Then the day and the streak are read, and the first request that needs a user makes the new account.
4. **Each session has an epoch.** A request belongs to the one in which it was asked. If that one ended, the request is not sent, or its answer is dropped, and the caller gets the same 503 as when there is no account.
5. **The mint waits for the Keychain.** A delete that fails still leads to a mint, and the old token is not read back in this run.
6. **`gone` is the exact 401 `no-session`.** Nothing is retried, and the phone forgets the session as in decision 3. The text says the account was no longer open on this phone. It does not claim a deletion, because a session can end while its account lives (ADR-0183).
7. **The phone loses every `miolos:` key,** which the site keeps. `mergeDayStatus` keeps a local *done* over the server's *pending*, so an old record would mark the new account's day. The `miolos-` keys stay: game settings, theme, vibration and the best times of free play, which no account ever held, belong to the phone.
8. **This is not hung on `onAccountReplaced`.** That also fires for an ordinary dead token, where the queued game must reach the new account.

## Consequences

- The wipe comes before the Keychain delete. If the app dies in between, the next launch finds a dead token and no game to move.
- A deletion whose answer is lost reads as `failed` though the account is gone. Pressing again gives `gone`. If the player does not press, the next refused request replaces the token as for any dead one, and the local records stay.
- Hoje's cards and an open daily are keyed on the epoch, so Termo's guess count, the answer to the introduction and a half-played board leave with the account. The measurements switch is keyed on every change of account, an ordinary dead token included.
- The new account exists within a second of the deletion, because the day and the streak are read for the screen behind. It is empty, and Privacidade says so.
- A session that ended elsewhere can be replaced before the player presses delete; the deletion then removes the new, empty account and says it is done. No app account lives in two places before sign-in, so #490 must close this.
- The site keeps its two outcomes: `gone` is its error text.

## Rejected

- **Only dropping the token:** requests already out would fill the screens and the queue again.
- **Restarting the app after a deletion:** it needs one more native module, and the player would not see the answer.
- **The same wipe on the site, in this change:** the site has the same old records, and a reload there does not clear them. It keeps what it does today; changing it is its own decision.
