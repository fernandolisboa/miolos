import { mkdir, mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";

import { PGlite } from "@electric-sql/pglite";
import { drizzle, type PgliteDatabase } from "drizzle-orm/pglite";
import { migrate } from "drizzle-orm/pglite/migrator";
import {
  afterAll,
  afterEach,
  beforeAll,
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from "vitest";

import { migrateDeployment } from "../src/deploy-migrations";

const PROJECT = "blue-bread-01069226";
const PRODUCTION_ENDPOINT = "ep-wandering-hill-awydhduj";
const PREVIEW_ENDPOINT = "ep-some-preview-a1b2c3d4";

interface Migration {
  tag: string;
  when: number;
  sql: string;
}

const FIRST = { tag: "0000_first", when: 100, sql: "create table a (id int)" };
const SECOND = {
  tag: "0001_second",
  when: 200,
  sql: "create table b (id int)",
};
const LATE = { tag: "0002_late", when: 150, sql: "create table late (id int)" };
const NEWER = { tag: "0003_newer", when: 300, sql: "create table c (id int)" };

let client: PGlite;
let db: PgliteDatabase;
const queries: string[] = [];
let folder: string;
const logged: string[] = [];

beforeAll(async () => {
  client = new PGlite();
  await client.waitReady;
  db = drizzle(client, {
    logger: { logQuery: (query) => queries.push(query) },
  });
}, 15_000);

afterAll(async () => {
  await client.close();
});

beforeEach(async () => {
  await client.exec(`
    drop schema if exists drizzle cascade;
    drop schema public cascade;
    create schema public;
    select pg_advisory_unlock_all();
    reset all;
  `);
  queries.length = 0;
  folder = await mkdtemp(path.join(tmpdir(), "miolos-migrations-"));
  await mkdir(path.join(folder, "meta"));
  logged.length = 0;
  vi.spyOn(console, "log").mockImplementation((line: string) => {
    logged.push(line);
  });
});

afterEach(async () => {
  vi.restoreAllMocks();
  await rm(folder, { recursive: true });
});

async function writeMigrations(...migrations: Migration[]): Promise<void> {
  for (const migration of migrations) {
    await writeFile(path.join(folder, `${migration.tag}.sql`), migration.sql);
  }
  await writeFile(
    path.join(folder, "meta", "_journal.json"),
    JSON.stringify({
      entries: migrations.map(({ tag, when }, idx) => ({
        idx,
        when,
        tag,
        breakpoints: true,
      })),
    }),
  );
}

async function connectTo(project: string, endpoint: string): Promise<void> {
  await client.query(
    "select set_config('neon.project_id', $1, false), set_config('neon.endpoint_id', $2, false)",
    [project, endpoint],
  );
}

function deploy(
  environment: string | undefined,
  runMigrations = (config: { migrationsFolder: string }) => migrate(db, config),
): Promise<void> {
  return migrateDeployment(db, {
    environment,
    migrationsFolder: folder,
    runMigrations,
  });
}

async function names(query: string): Promise<string[]> {
  const { rows } = await client.query<{ name: string }>(query);
  return rows.map(({ name }) => name);
}

const publicTables = () =>
  names(
    "select tablename as name from pg_tables where schemaname = 'public' order by 1",
  );

describe("migrateDeployment: a migration Drizzle would skip", () => {
  beforeEach(async () => {
    await connectTo(PROJECT, PRODUCTION_ENDPOINT);
    await writeMigrations(FIRST, SECOND);
    await deploy("production");
  });

  it("T-DB-S445: a late file beside a newer one throws, and neither is applied", async () => {
    await writeMigrations(FIRST, SECOND, LATE, NEWER);

    await expect(deploy("production")).rejects.toThrow(
      /0002_late[\s\S]*regenerate/,
    );
    expect(await publicTables()).toEqual(["a", "b"]);
  });

  it("T-DB-S446: a late file with the same `when` as the last applied one throws", async () => {
    await writeMigrations(FIRST, SECOND, { ...LATE, when: SECOND.when });

    await expect(deploy("production")).rejects.toThrow("0002_late");
  });

  it("T-DB-S447: a file edited after it was applied throws and says to restore it", async () => {
    await writeMigrations(
      FIRST,
      { ...SECOND, sql: "create table b (id bigint)" },
      NEWER,
    );

    await expect(deploy("production")).rejects.toThrow(
      /0001_second[\s\S]*restore/,
    );
    expect(await publicTables()).toEqual(["a", "b"]);
  });

  it("T-DB-S448: ledger rows with no local file are fine, as after a rollback", async () => {
    await writeMigrations(FIRST);

    await deploy("production");
    expect(await publicTables()).toEqual(["a", "b"]);
  });
});

describe("migrateDeployment: applying", () => {
  it("T-DB-S449: an empty database gets every file, a second run is a no-op, and each says what it did", async () => {
    await connectTo(PROJECT, PREVIEW_ENDPOINT);
    await writeMigrations(FIRST, SECOND);

    await deploy("preview");
    await writeMigrations(FIRST, SECOND, NEWER);
    await deploy("preview");
    await deploy("preview");

    expect(await publicTables()).toEqual(["a", "b", "c"]);
    const target = `project ${PROJECT}, endpoint ${PREVIEW_ENDPOINT}`;
    expect(logged).toEqual([
      expect.stringContaining(target),
      "Migrations applied: 2.",
      expect.stringContaining(target),
      "Migrations applied: 1.",
      expect.stringContaining(target),
      "Migrations applied: 0.",
    ]);
  });

  it("T-DB-S450: a failing file rolls back every pending one and rejects", async () => {
    await connectTo(PROJECT, PRODUCTION_ENDPOINT);
    await writeMigrations(FIRST, { ...SECOND, sql: "select no_such_column" });

    await expect(deploy("production")).rejects.toThrow();
    expect(await publicTables()).toEqual([]);
    expect(logged).not.toContainEqual(expect.stringContaining("applied"));
  });

  it("T-DB-S451: it waits 10 min for the advisory lock, then runs the migrations holding it under a 10 s lock_timeout and a 3 min statement_timeout", async () => {
    await connectTo(PROJECT, PRODUCTION_ENDPOINT);
    await writeMigrations(FIRST);
    let during: string[] = [];

    await deploy("production", async () => {
      during = await names(
        `select current_setting('lock_timeout') as name
         union all select current_setting('statement_timeout')
         union all select locktype from pg_locks where locktype = 'advisory' and granted`,
      );
    });

    expect(during).toEqual(["10s", "3min", "advisory"]);
    const wait = queries.findIndex((query) => query.includes("'10min'"));
    const lock = queries.findIndex((query) => query.includes("advisory_lock"));
    const ledger = queries.findIndex((query) =>
      query.includes("__drizzle_migrations"),
    );
    expect(wait).toBeGreaterThan(-1);
    expect(lock).toBeGreaterThan(wait);
    expect(ledger).toBeGreaterThan(lock);
  });
});

describe("migrateDeployment: the target guard", () => {
  it.each([
    ["production", PROJECT, PREVIEW_ENDPOINT],
    ["production", PROJECT, ""],
    ["production", "other-project-1", PRODUCTION_ENDPOINT],
    ["production", "", PRODUCTION_ENDPOINT],
    ["preview", PROJECT, PRODUCTION_ENDPOINT],
    ["preview", PROJECT, ""],
    ["preview", "other-project-1", PREVIEW_ENDPOINT],
    ["preview", "", PREVIEW_ENDPOINT],
    ["development", PROJECT, PREVIEW_ENDPOINT],
    ["", PROJECT, PREVIEW_ENDPOINT],
    [undefined, PROJECT, PREVIEW_ENDPOINT],
  ])(
    "T-DB-S452: %s refuses project %j, endpoint %j before any write",
    async (environment, project, endpoint) => {
      await connectTo(project, endpoint);
      await writeMigrations(FIRST);
      const runMigrations = vi.fn(() => Promise.resolve());

      await expect(deploy(environment, runMigrations)).rejects.toThrow(
        "Refusing to migrate",
      );
      expect(runMigrations).not.toHaveBeenCalled();
      expect(queries).toHaveLength(1);
    },
  );

  it("T-DB-S453: a database without the Neon settings is refused", async () => {
    const plain = new PGlite();
    const runMigrations = vi.fn(() => Promise.resolve());

    for (const environment of ["production", "preview"]) {
      await expect(
        migrateDeployment(drizzle(plain), {
          environment,
          migrationsFolder: folder,
          runMigrations,
        }),
      ).rejects.toThrow("Refusing to migrate");
    }
    expect(runMigrations).not.toHaveBeenCalled();
    await plain.close();
  }, 15_000);
});
