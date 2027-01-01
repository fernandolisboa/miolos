# ADR-0183 — An account's first email leaves only the confirming browser signed in

**Status:** Accepted — 2026-12-24
**Amended by:** [ADR-0203](./0203-the-app-signs-in-with-a-code-and-a-link-signs-nobody-else-out.md) (#490) — the Context: a merge no longer signs the other sessions of the account out. Decision 1 stands for an account's first email; decision 3's check now lives in `completeAttach`, which a code confirms through too. The Consequences: the attach form no longer says that the browser that asked is signed out, only that the account opens where the link is confirmed, and "it is not built" is true of the site alone: the app has the code
**Depends on:** [ADR-0050](./0050-email-attach-magic-link-tokens-consents-and-the-lgpd-minimum.md), [ADR-0089](./0089-sign-in-with-google-links-an-id-and-an-identified-account-wins-the-merge.md), [ADR-0182](./0182-a-merge-drops-the-requesters-reminder-devices.md)
**Amends:** ADR-0050 decision 13 (_"The plain-attach no-collision path keeps its sessions"_) and ADR-0089 (where a Google account attaches its email); [ADR-0166](./0166-two-carriers-for-one-session.md) decision 4 (_"The bearer only picks the carrier"_: with Google linked it is also the proof of decision 3)

## Context

One button on `/vincular` had two results. After a merge only the browser that pressed it is signed in (ADR-0050 decision 13), and the requester's reminder devices are dropped (ADR-0182). From a new email on, that email is what the account belongs to, so both results should end the same way.

## Decision

1. **The first email drops the account's sessions, push subscriptions and phone tokens.** `attachEmailToUser` deletes them in the same statement that writes the email, when the account had none. The confirm then opens one fresh session, for the browser or app that pressed the button, and the site registers that browser's reminder again (ADR-0182 decision 2).
2. **One statement, not a delete before or after.** Deleting first would leave an account with no session and no email if the write failed or `users_verified_email_uq` refused it. Deleting after would not happen if the request died in between. The same statement writes only over no email or the same email, and the route answers 409 `email-already-attached` when it wrote nothing: that replaces the separate read that ADR-0050 kept as a backstop.
3. **An account with another sign-in takes its first email only from a browser signed in to it.** With Google linked, a confirm that does not present a session of that account answers 409 `other-browser` and writes nothing. The link is spent; `/vincular` says to sign in with Google there and ask for a new one. The check reads `holdsIdentityHandle`, so Sign in with Apple (#490) is covered.
4. **Confirming the email an account already has drops nothing.** Nothing about the account changes. An account that removed its email and attaches one again has none, so decision 1 applies.
5. **A write to an account belongs to the session that is live when it happens.** `writePreamble` takes in the body before it reads the session, and a Google sign-in checks its session again after linking in place.

## Rejected

- **Drop on every confirm:** a repeated confirm would sign out the other devices of a player whose account did not change.
- **Keep everything when the same browser confirms:** two rules to explain. Without Google the account has only that browser, so nothing is saved.
- **Unlink Google at the first email:** the player's next Google sign-in would open a new, empty account that can no longer be merged with this one.

## Consequences

- A player who asks on one browser and opens the link in another is signed out of the first. It starts a new anonymous account on its next visit; the games are on the account with the email, and a link asked for and opened there brings them back. The attach form now says so. This was already true of a merge.
- **The site installed on an iPhone's Home Screen loses its session this way every time**, with its reminder: iOS opens mail links in the browser, whose cookies are separate. A new link opens there again, so the way back is Google: link it in the browser, then sign in with it in the installed app (not tested on a device). A code typed where the link was asked for would remove this cost; it is not built.
- An address typed wrong and confirmed by its owner takes the account along, with its games.
- If the request dies between the attach and the fresh session, no browser is signed in; a new link for the same email brings the account back. The refusals now point to Ajustes, where an account with no email always finds the form.
- A reminder registration being written at the same instant as the email can survive it. It opens nothing.
- A Google player's other devices sign in with Google again and get the same account.
- The app (#490) must confirm with its own bearer. If its link opens in the phone's browser instead, the app's session ends.
