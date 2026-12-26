# ADR-0194 — The app reads the archive over public, uncached routes and plays it on the daily's screens

**Status:** Accepted — 2026-12-26 (issue #491)
**Depends on:** [ADR-0004](./0004-no-unpublished-puzzle-reaches-the-client.md), [ADR-0024](./0024-buffer-stores-validated-content-reads-strip-inside-the-wall.md), [ADR-0066](./0066-a-late-sync-is-credited-from-a-server-seen-day.md), [ADR-0159](./0159-the-archive-calendar-picks-months-and-years-in-place.md), [ADR-0168](./0168-contracts-only-grow-once-apps-are-installed.md)
**Amends, for the app only:** [ADR-0053](./0053-the-archive-is-a-public-past-only-read-and-a-late-write.md) decision 1 (today's date is *missing* there, not sent on to the daily, and there is no month route) and decision 9, and [ADR-0060](./0060-the-day-payload-is-server-truth-and-the-device-may-only-add-to-it.md) consequence (d) (the archive shares the daily's screen root, and a test at run time keeps the day store out of it instead of the module graph)

## Context

The site reads the archive from the database while it renders, so no API route served it. The app needs one, from versions that stay installed for years. A withdrawn puzzle (`killed_at`) is only a database write: nothing can reach a phone and delete a copy.

## Decision

1. **Three public reads, past days only:** `GET /archive` (every date), `GET /archive/day?date=` (which games that day has) and `GET /archive/<game>?date=` (the same answer as `/daily/<game>`). The wall stays in `packages/db/src/published.ts`. Today, the future, a withdrawn puzzle and a day that never was get one same `404 no-puzzle`, so an answer never says that a future puzzle exists.
2. **`no-store` on every answer, and nothing in the app's storage.** The calendar and the day are read again on focus, on return to the app and on *online*; what is on screen stays until the new answer comes. A puzzle is read on each opening. An open board or a late result stays put, as on the site.
3. **The whole calendar in one answer.** Months and years come from the dates, so a month step waits for nothing. It grows about 5 KB a year.
4. **The games of a day are an object with one boolean per game,** as in `/day`. A list of names would break an installed app on an eighth game.
5. **The reads carry no session** and never create an account.
6. **An archived puzzle uses the daily's own component, given a date.** `DailyRoute` splits before anything of today is mounted: no known day, no claim, and no `/day` until its record settles (ADR-0191 decision 9). `DailyPlace` says where the game is played: its back link, its note and its ending. `T-MOB-S1341` opens all seven with a day store that says the same date is done, and still gets the board.

## Consequences

- The archive does not open offline. A past board, in progress or finished, stays in the play record while it is among the 50 newest past ones, as on the site; a result still waiting to be sent always stays.
- Yesterday's puzzle, solved today by a player the server saw yesterday, counts for the streak. That is ADR-0066, the same as on the site.
- A daily left at midnight goes on from the archive: both use the same record.
- No link inside the app leads to today's date or to a month. Links from outside (#490, #494) decide whether both must open.

## Rejected

- **One read per month:** a wait on every step, to save a few KB.
- **One route for all games with a union answer:** an eighth game would widen a contract that installed apps already read.
- **Keeping past puzzles on the phone:** a copy outlives the takedown.
- **Separate archive screens per game,** as on the site: seven more files, for a graph rule that costs nothing in one app bundle.
