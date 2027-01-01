# ADR-0191 — The app carries its session in the transport, and Hoje shows only the server's day

**Status:** Accepted — 2026-12-25 (issue #488)
**Amended by:** [ADR-0196](./0196-deleting-the-account-inside-the-app.md) (#492) — decision 3: a deletion also starts a new account, so a run mints at most once per account, and while a deletion runs a refused token is not replaced.
**Amended by:** [ADR-0203](./0203-the-app-signs-in-with-a-code-and-a-link-signs-nobody-else-out.md) (#490) — decision 3: signing in puts another account's token in place of this one, and a sign-in, or one with no clear answer, gives the run its one mint back. The Consequences: *Sair neste celular* and the code are the way out and the way back
**Depends on:** [ADR-0004](./0004-no-unpublished-puzzle-reaches-the-client.md), [ADR-0066](./0066-a-late-sync-is-credited-from-a-server-seen-day.md), [ADR-0165](./0165-the-native-clients-are-expo-with-screens-written-for-native.md), [ADR-0167](./0167-the-shared-play-logic-is-a-package-behind-platform-ports.md)
**Amends, for the app only:** [ADR-0048](./0048-the-streak-is-a-client-fetched-server-computed-value.md) (the stamp shows no number until the server answers, not a zero); [ADR-0060](./0060-the-day-payload-is-server-truth-and-the-device-may-only-add-to-it.md) decision 5 (the day answer is stored, and read again after a settled record and after a puzzle newer than the day) and consequence (d) (the known day, the streak and the dailies read the day store too; an archive screen must not); [ADR-0065](./0065-a-cross-device-done-day-opens-a-completed-view.md) decision 1 (a game done elsewhere shows the stamp, time and hints, or Termo's guess count, and the streak; the rest came with #489, [ADR-0192](./0192-the-app-shares-through-the-system-sheet-alone.md)); [ADR-0157](./0157-feitos-hoje-settles-before-first-paint-and-never-moves-after.md) decision 2 (a visit is a focus); [ADR-0166](./0166-two-carriers-for-one-session.md) decision 3 (when the app starts over); [ADR-0171](./0171-how-native-boards-are-drawn-touched-and-read-aloud.md) (`isOnline` and `online` are real, and Hoje replaces the placeholder); [ADR-0172](./0172-the-app-is-checked-as-a-release-build-on-both-platforms.md) decision 6 (the development screens open from `/telas`)

## Context

The app has no cookie and no page load. It keeps its own token, stays open for days, and starts with no network. A wrong step here costs an anonymous player the streak for good, because nothing else names the account.

## Decision

1. **The bearer lives in the app's `http.send`** (`apps/mobile/src/platform/session.ts`), not in the shared `session/bootstrap.ts`, which keeps its one mint for the life of a page. Every request that needs a user waits for a token: read once, or one `POST /session/native` for all of them. Only URLs under the API's base get it, a redirect is an error, and the public paths carry none.
2. **The token is in the Keychain or the Keystore** (`expo-secure-store`), under a key that names the API's host. On iOS it is readable after the first unlock, and it follows the player through a reinstall and an encrypted backup. Android's backups exclude it.
3. **When the app may start a new account:** nothing is stored, or the server answers the exact 401 `no-session` to the stored token. At most one mint succeeds in a run. A read that throws never mints. A mint that fails with an answer becomes a `503` for the waiting request, never its own status, because the sync drops a finished game on some 4xx.
4. **"Online" is what our own requests say** (`network.ts`). No answer means offline; an error answer does not. Then the app asks `/app/status` after 5, 10, 20, 40 and every 60 s while it is visible, and the first good answer fires the `online` event that the sync, the day and Termo already listen to. The delays start over only after two minutes with no silent request, so a route that never answers cannot make a tight loop.
5. **The server decides the day** (`day/known-day.ts`). The last `/day` answer is stored and shown with its own date, and a line says so once a read has failed. At a cold start, a phone clock that disagrees with it makes Hoje wait for the server; the clock never chooses a date.
6. **A puzzle once opened reopens offline, only while Hoje is on its day.** One slot per game, parsed on read. No prefetch: it would be seven requests on each launch, for games most players do not open.
7. **A board open at midnight stays,** with a line and a link to today's. It never swaps by itself, and a game done elsewhere stays done.
8. **A visit to Hoje is a focus.** It stays mounted under a game, so *Feitos hoje* is split again when it comes back to the front or when the date changes, and otherwise never while the player looks at it. The onboarding card asks once per launch.
9. **After every record that settles, the day and the streak are read again,** also for yesterday's game, which changes the streak and not today's day. A new date or a new account clears the number first.

## Consequences

- On an iPhone, whoever reinstalls the app gets the same account. #490 owes a way out before an account can hold an e-mail.
- If the server drops a session made in this run, the app gets 401 until it restarts. The alternative is a loop of new accounts.
- A Keystore entry that always throws blocks the account until the app's data is cleared.
- `apps/api/scripts/local-api.ts` plays the whole day on both devices (`dia.yaml`), and counts accounts.

## Rejected

- **A session port on `bootstrap.ts`:** the site would carry it, and `/day` and `/streak` never go through a second mint.
- **A network library:** one more dependency and two Android permissions, and it cannot see our API being down.
- **The phone's date when offline:** a wrong clock would show an empty day, or another day's games.
