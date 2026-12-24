import "server-only";

import { createDb, type Db } from "@miolos/db";

export function getDb(): Db {
  const url = process.env.WEB_DATABASE_URL;
  if (!url) {
    throw new Error("WEB_DATABASE_URL is not set");
  }
  return createDb(
    process.env.VERCEL_ENV === "preview" ? onPreviewHost(url) : url,
  );
}

// see ADR-0181
function onPreviewHost(productionUrl: string): string {
  const host = process.env.PGHOST;
  const url = new URL(productionUrl);
  url.hostname = host ?? "";
  // The setter ignores a value it cannot parse, which would keep production.
  if (!host || url.hostname !== host) {
    throw new Error("PGHOST is not set to this preview's database host");
  }
  return url.href;
}
