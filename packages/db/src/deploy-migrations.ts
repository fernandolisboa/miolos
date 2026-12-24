import { readFileSync } from "node:fs";

import { sql, type SQL } from "drizzle-orm";
import { readMigrationFiles, type MigrationConfig } from "drizzle-orm/migrator";

const PROJECT_ID = "blue-bread-01069226";
const PRODUCTION_ENDPOINT_ID = "ep-wandering-hill-awydhduj";

interface SessionDb {
  execute(query: SQL): PromiseLike<{ rows: Record<string, unknown>[] }>;
}

async function assertTarget(
  db: SessionDb,
  environment: string | undefined,
): Promise<void> {
  const { rows } = await db.execute(sql`
    select current_setting('neon.project_id', true) as project,
           current_setting('neon.endpoint_id', true) as endpoint
  `);
  const { project, endpoint } = rows[0] ?? {};
  const isProduction = endpoint === PRODUCTION_ENDPOINT_ID;
  const allowed =
    project === PROJECT_ID &&
    ((environment === "production" && isProduction) ||
      (environment === "preview" && Boolean(endpoint) && !isProduction));

  const target = `environment ${environment}, project ${String(project)}, endpoint ${String(endpoint)}`;
  if (!allowed) {
    throw new Error(
      `Refusing to migrate: wrong database for this deploy (${target}). See ADR-0181.`,
    );
  }
  console.log(`Migrating ${target}.`);
}

async function readLedger(
  db: SessionDb,
): Promise<{ hashes: Set<unknown>; newest: number }> {
  const table = await db.execute(
    sql`select to_regclass('drizzle.__drizzle_migrations')::text as name`,
  );
  if (!table.rows[0]?.name) {
    return { hashes: new Set(), newest: -Infinity };
  }
  const { rows } = await db.execute(
    sql`select hash, created_at from drizzle.__drizzle_migrations`,
  );
  return {
    hashes: new Set(rows.map(({ hash }) => hash)),
    newest: Math.max(
      -Infinity,
      ...rows.map(({ created_at }) => Number(created_at)),
    ),
  };
}

function readTags(migrationsFolder: string): string[] {
  const journal = JSON.parse(
    readFileSync(`${migrationsFolder}/meta/_journal.json`, "utf8"),
  ) as { entries: { tag: string }[] };
  return journal.entries.map(({ tag }) => tag);
}

export async function migrateDeployment(
  db: SessionDb,
  {
    environment,
    migrationsFolder,
    runMigrations,
  }: {
    environment: string | undefined;
    migrationsFolder: string;
    runMigrations: (config: MigrationConfig) => Promise<void>;
  },
): Promise<void> {
  await assertTarget(db, environment);

  // The lock lives until the session closes, so the caller must close it.
  await db.execute(sql`select set_config('lock_timeout', '10min', false)`);
  await db.execute(sql`select pg_advisory_lock(516)`);
  await db.execute(sql`select set_config('lock_timeout', '10s', false)`);
  await db.execute(sql`select set_config('statement_timeout', '3min', false)`);

  const files = readMigrationFiles({ migrationsFolder });
  const tags = readTags(migrationsFolder);
  const { hashes, newest } = await readLedger(db);

  const skipped = tags.filter((_, index) => {
    const file = files[index];
    return file && file.folderMillis <= newest && !hashes.has(file.hash);
  });
  if (skipped.length > 0) {
    throw new Error(
      `Nothing was applied: Drizzle would skip ${skipped.join(", ")}, because a newer migration already ran here.
- Never applied: regenerate it with db:generate, so its \`when\` in the journal is the newest.
- Edited after it was applied: restore the file and put the change in a new migration.
- On a preview only: delete this branch's preview/ branch in Neon and push again for a fresh copy.`,
    );
  }

  await runMigrations({ migrationsFolder });
  const applied = files.filter(({ folderMillis }) => folderMillis > newest);
  console.log(`Migrations applied: ${applied.length}.`);
}
