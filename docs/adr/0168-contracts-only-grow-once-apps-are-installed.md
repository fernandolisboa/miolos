# ADR-0168 — Contracts only grow once apps are installed, and the server says when an app is too old

**Status:** Accepted — 2026-12-24 (issue #481)
**Depends on:** [ADR-0025](./0025-remote-config-is-a-database-table.md), [ADR-0166](./0166-two-carriers-for-one-session.md)
**Amends:** [ADR-0048](./0048-the-streak-is-a-client-fetched-server-computed-value.md) decision 3: a response may gain a field in place; the ADRs that cite that rule follow, and the deploy-skew refusals ADR-0065 decision 2, ADR-0138, ADR-0146 and ADR-0148 rest on no longer happen. [ADR-0024](./0024-buffer-stores-validated-content-reads-strip-inside-the-wall.md) decision 3: the public projection's schemas are tolerant; the allowlist pick and the strict stored content stand. [ADR-0040](./0040-the-termo-daily-stores-the-drawn-answer.md) consequence (a), [ADR-0051](./0051-statistics-are-read-time-derivations-on-closed-contracts.md), [ADR-0052](./0052-medals-are-derived-facts-plus-curated-grants.md) decision 5 and [ADR-0060](./0060-the-day-payload-is-server-truth-and-the-device-may-only-add-to-it.md): their response schemas drop an unknown key instead of refusing it. [ADR-0097](./0097-admins-are-an-env-allow-list-and-edit-remote-config-through-the-api.md) decision 5: a version key is a text row.

## Context

The site and the API deploy together, so both ends were strict and a stale client lasted minutes. An installed app stays on a phone for months, and nothing can be fixed in it from outside. With strict responses, one new field or an eighth game would make it refuse the whole payload.

## Decision

1. **Responses are tolerant, requests are strict.** Every response schema an app can read is `z.object`, which drops unknown keys; an unknown game is an unknown key. Requests, stored content, `/admin` and cron stay strict. The routes answer the *parsed* value, so a key the schema does not declare still never leaves the server (ADR-0004).
2. **Contracts change by adding.** A response gains fields and never loses, renames, loosens or widens one: a new enum value, a new board size or a new `null` is a break. A request gains only optional fields, and the API keeps taking what an old app sends. A response never closes over the game list outside its own key.
3. **Status and error codes are contract too.** Never give one another meaning. A new refusal on `POST /completions` must not be 400, 403, 404, 415 or 422 unless the finished game is meant to be lost: the app drops it for good.
4. **The released contract is a fixture.** `packages/core/test/released/` holds one JSON file per release still in use: the schemas of every endpoint in `APP_CONTRACT`, sample requests, and bodies the app refuses. CI also fails on a strict response or an open request (T-CORE-S389a). Each is checked against today's API. `unreleased.json` always equals today's contract and is regenerated with `WRITE_RELEASED_CONTRACT=1`; a release copies it to `<version>.json`, which is never edited. The file goes when the minimum version passes it.
5. **Every app request carries `X-Miolos-App: ios/1.4.0`.** `GET /app/status` compares it with `minimumIosVersion` or `minimumAndroidVersion` (remote config, `/admin`, default `0.0.0`) and answers `updateRequired`. The comparison is on the server because it can then change without a release.
6. **No other route refuses an old version,** so finished games sync before and behind the update screen. No answer from `/app/status` never starts a block; one already shown stays until the server lifts it or the app restarts.
7. **No over-the-air updates in v1.** The minimum version already covers the emergency, and an update channel would be a second way to ship code, with its own signing, rollback and store rules.

## Consequences

- A break that cannot be avoided takes a new endpoint, or a minimum version above every app that would fail.
- A minimum raised before that version is in the store locks players out. `/admin` says so; lowering it is immediate.
- Until the first public release the fixture is free to change. The first `<version>.json` is the point of no return (#494).
- **What the check cannot see:** status codes, error strings, headers and meaning, which the route tests pin; a route that answers with another schema than the one listed; and a `refine` or anything after a `.pipe`, which JSON Schema omits; and, as Zod 4.6 prints them, a length check added to a tuple and a bound on a record's numeric keys. Sample requests and refused bodies stand in for those, and a refused body stops proving anything about an old release once its endpoint gains a required field.
- A route that forgets to declare a new field now sends the answer without it instead of failing. Only a test that asserts the new field's value sees that. The route tests also compare the raw body with the parsed one, which catches a route that stops parsing.
- An old app that syncs settings writes back only the keys it knows. The server merges instead, so that needs no app release ([ADR-0195](./0195-settings-writes-merge-on-the-server-and-an-app-resyncs-without-a-page-load.md)).

## Rejected

- **Strict schemas plus a tolerant wrapper in the client:** one direct `.parse` in an app already installed is a bug nobody can fix.
- **The app compares versions itself:** the rule would be frozen in every release.
- **Refusing old versions on every route (426):** it would hold finished games hostage to an update.
- **A frozen copy of the old schemas as code:** it sees refines, but nobody can review its diff.
