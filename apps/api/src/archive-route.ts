import { calendarDateString, type ProjectedGame } from "@miolos/core";
import { getArchivedDaily, type Db } from "@miolos/db";
import type { NextRequest } from "next/server";

import { getDb } from "./db";
import { appErrorResponse, appResponse } from "./http/responses";

type ResponseSchema = { parse(body: unknown): unknown };

export async function archiveRead(
  schema: ResponseSchema,
  read: (db: Db) => Promise<unknown>,
): Promise<Response> {
  try {
    const body = await read(getDb());
    return body === undefined
      ? appErrorResponse(404, "no-puzzle")
      : appResponse(schema.parse(body));
  } catch {
    return appErrorResponse(500, "internal");
  }
}

export function archiveDateRead(
  schema: ResponseSchema,
  read: (db: Db, date: string) => Promise<unknown>,
): (request: NextRequest) => Promise<Response> {
  return async (request) => {
    const date = calendarDateString.safeParse(
      request.nextUrl.searchParams.get("date"),
    );
    return date.success
      ? archiveRead(schema, (db) => read(db, date.data))
      : appErrorResponse(400, "invalid-date");
  };
}

export const archiveRoute = (game: ProjectedGame, schema: ResponseSchema) =>
  archiveDateRead(schema, (db, date) => getArchivedDaily(db, game, date));
