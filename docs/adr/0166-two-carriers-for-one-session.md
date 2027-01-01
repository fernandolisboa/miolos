# ADR-0166 — Two carriers for one session: the web's cookie and the app's bearer token

**Status:** Accepted — 2026-12-24 (issue #475)
**Amended by:** [ADR-0191](./0191-the-app-carries-its-session-in-the-transport-and-hoje-shows-only-the-servers-day.md) (#488) — decision 3: when the app starts over with a new account.
**Amended by:** [ADR-0183](./0183-an-accounts-first-email-leaves-only-the-confirming-browser-signed-in.md) — decision 4: when an account with Google linked confirms its first email, the bearer is also the proof that the app is signed in to it
**Amended by:** [ADR-0203](./0203-the-app-signs-in-with-a-code-and-a-link-signs-nobody-else-out.md) (#490) — the Consequences: the app needs no switch-account step. A code belongs to the phone's own account, whose games join the other, so nothing is left behind
**Depends on:** [ADR-0003](./0003-anonymous-first-identity-with-email-recovery.md)
**Amends:** [ADR-0022](./0022-opaque-session-tokens-in-a-sessions-table.md) (the client may hold the token itself, outside a cookie); [ADR-0050](./0050-email-attach-magic-link-tokens-consents-and-the-lgpd-minimum.md) decision 1 (a native confirm gets the token in the body); [ADR-0097](./0097-admins-are-an-env-allow-list-and-edit-remote-config-through-the-api.md) decisions 2 and 3 and [ADR-0100](./0100-admins-and-superusers-are-attached-emails-in-admin-users.md) decisions 3 and 4 (`/admin` answers cookie sessions only); [ADR-0069](./0069-telemetry-is-five-server-anchored-events-over-a-hand-rolled-capture.md) decision 2 (a bearer resolves `distinct_id` too)

## Context

The API knew a session only as the `miolos_session` cookie. An installed app has no browser cookie jar to rely on; it keeps the token in the device's secure storage and sends it itself. The `sessions` table, the token and the hash do not need to change. What does change is who may read a token from a response, and the web's `HttpOnly` cookie exists so that no script can.

## Decision

1. **One reader.** `presentedSession` (`apps/api/src/session/presented.ts`) turns a request into a carrier and a token. If an `Authorization` header exists, even malformed, the carrier is `bearer` and the cookie is ignored: the header wins and never falls back. The Google callback, a browser redirect, is the one route that reads the cookie itself.
2. **A separate mint, `POST /session/native`.** It always mints, ignores any presented session and returns `sessionToken` in the body. `POST /session` has no path that puts a token in a body, so a script injected into the site cannot use it to read the `HttpOnly` token.
3. **401, not a new identity.** `POST /session` with a dead bearer answers 401 `no-session` and mints nothing. The app decides to start over; the web's cookie still re-mints as before.
4. **A bearer confirm.** `POST /attach/confirm` resolves the bearer first and answers 401 before it claims the link, so a dead bearer does not burn it. On success the fresh token is in the body. The bearer only picks the carrier.
5. **Token responses share `appResponse`:** `no-store`, no cookie, no CORS grant.
6. **`/admin` takes the cookie only** (`cookieToken`). The app has no admin screen, so its carrier does not open the admin API, and a bearer beside a valid cookie is refused too.
7. **The closed preflight is the guard.** `Access-Control-Allow-Headers` stays `Content-Type`, so no page on another origin, the site included, can send a bearer to the API. The mint has no `OPTIONS` and keeps the cross-site guard.

## Consequences

- **An app must hold a live bearer before it confirms a link.** Without one the confirm is the web's: the link is spent and the session goes to a cookie the app cannot read. #490 owns that order. The app must also repeat ADR-0050 decision 14's switch-account step: the link may belong to another account, and the response does not say so.
- `POST /account/delete` still sends its clearing `Set-Cookie` to a bearer caller. It clears nothing there.
- The carrier is not a second credential: whoever steals a token can send it either way, `/admin` included. Decision 6 narrows what an app or a page can do by accident; it does not contain a theft.
- The mint is unauthenticated and unthrottled, like `POST /session`. ADR-0022 asked to revisit that before launch, and no revisit is recorded. This route adds no exposure, since a script can already mint and read `Set-Cookie`; a future limit must cover both routes.
- A script on the site can still request a link to an attacker's inbox and confirm it elsewhere. That path predates this ADR and does not depend on the carrier.
- A bearer has no sliding client-side expiry: it lives until its row is deleted.
- A new `/admin` route or method turns `T-API-S416` red until the test exercises it with a bearer.

## Rejected

- **A flag on `POST /session` that returns the token:** any script on the site could set it.
- **Falling back to the cookie when the bearer is dead:** two identities in one request, and the app would write to the wrong one in silence.
- **Granting `Authorization` in CORS:** no web client needs it, and it would let a page use a stolen token from the browser.
