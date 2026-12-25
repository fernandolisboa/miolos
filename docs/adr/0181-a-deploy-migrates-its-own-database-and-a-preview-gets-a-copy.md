# ADR-0181 — A deploy migrates its own database, and a preview gets a copy

**Status:** Accepted — 2026-12-24 (issue #516)
**Amends:** [ADR-0038](./0038-termo-guesses-are-judged-by-a-stateless-server-route.md) (h) (migrations by hand); [ADR-0014](./0014-apps-web-reads-the-database-directly-for-public-pages.md) (the web build may run migrations; runtime writes stay in `apps/api`); [ADR-0026](./0026-completions-are-write-once-rows-on-time-is-derived.md) (a preview takes the host of `WEB_DATABASE_URL` from the integration); [ADR-0050](./0050-email-attach-magic-link-tokens-consents-and-the-lgpd-minimum.md) decision 12 (a deleted account stays in existing preview copies until they are deleted)

## Context

Fernando ran every migration by hand, once against another app's database by mistake. Every preview used the production database, so a migration on an unmerged branch could not be automated safely.

## Decision

1. **The Vercel build migrates before it builds.** `buildCommand` in both apps runs `packages/db/scripts/migrate-deployment.ts`. A failure stops the deploy and the old version keeps serving. Both apps run it because either may finish first; an advisory lock puts them in line and the second finds nothing to do.
2. **Each preview gets a Neon branch**, a copy of production, through the Vercel integration. The web app keeps its read-only role there: only the host of `WEB_DATABASE_URL` changes.
3. **The script asks the database which one it is.** Production must be Miolos's production endpoint, a preview must be any other endpoint of the Miolos project, and anything else refuses. The endpoint, not the branch: a Neon restore changes the branch id and keeps the endpoint.
4. **It refuses a migration Drizzle would skip.** Drizzle applies only files newer than the last one recorded, so one generated early and merged late is skipped in silence. The check runs before anything is applied.
5. **Preview copies are deleted** by `neon-preview-cleanup.yml` on every push to `main`, which a merge is, and once a day: those whose PR is closed, those over 1 day old with no open PR, and all over 5 days, before the copy's buffer runs dry. Dependabot branches get no deploy.

## Rules for a migration

- **It must work with the code already in production**, which serves until the build ends and again after a rollback. Add first, remove in a later PR.
- Never edit one that has run. No `CREATE INDEX CONCURRENTLY`, and no long backfill beside a schema change: everything pending commits in one transaction, and a statement has 3 minutes. A schema change waits at most 10 seconds for its table: behind a long read it would queue every other query too.

## Rejected

- **GitHub Actions as the runner:** nothing makes the Vercel deploy wait for it.
- **An empty database for previews:** the `impeccable` gate needs published puzzles.
- **Vercel's own cleanup:** it follows deployment retention, which on a project this size may never delete a copy.

## Consequences

- The Neon free plan allows 10 branches. Beyond that a new preview fails; production does not.
- Previews spend the same 100 compute hours a month as production, and at 100 production stops. The daily run goes red above 85. The way out is to untick *Preview* on the Neon connection: previews then refuse to build.
- A copy holds players' data, behind the Vercel login, and keeps an account deleted in production for up to 5 more days.
- The guard stops mistakes, not malice: Neon copies role passwords to a branch, so a preview's owner password also opens production, as it did before.
- `NEON_API_KEY` is limited to the Miolos project but can change its production database, so it lives in the GitHub environment `neon`, which only `main` can use. The cleanup therefore runs on pushes to `main` and checks out nothing. Not on `pull_request_target`: GitHub blocks that event by default in public repositories since 2026-12-02.
- If production ever moves to another endpoint, `PRODUCTION_ENDPOINT_ID` changes in the same step, or deploys refuse.
- A preview's web app still calls the API that `NEXT_PUBLIC_API_URL` names, not its own.
