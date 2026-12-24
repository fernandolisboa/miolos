import { fileURLToPath } from "node:url";

import { Client } from "@neondatabase/serverless";
import { drizzle } from "drizzle-orm/neon-serverless";
import { migrate } from "drizzle-orm/neon-serverless/migrator";

import { migrateDeployment } from "../src/deploy-migrations.ts";

async function main(): Promise<void> {
  const connectionString = process.env.DATABASE_URL_UNPOOLED;
  if (!connectionString) {
    throw new Error("DATABASE_URL_UNPOOLED is not set");
  }
  const client = new Client({
    connectionString,
    connectionTimeoutMillis: 30_000,
  });
  try {
    await client.connect();
  } catch (error) {
    throw new Error("Could not connect to the database", { cause: error });
  }
  try {
    await client.query("set statement_timeout = '3min'");
    const db = drizzle({ client });
    await migrateDeployment(db, {
      environment: process.env.VERCEL_ENV,
      migrationsFolder: fileURLToPath(
        new URL("../migrations", import.meta.url),
      ),
      runMigrations: (config) => migrate(db, config),
    });
  } finally {
    await client.end();
  }
}

try {
  await main();
} catch (error) {
  // Messages only: the error for a malformed URL carries the whole URL,
  // password included, in its `input` property.
  for (let cause = error; cause instanceof Error; cause = cause.cause) {
    console.error(cause.message);
  }
  process.exit(1);
}
