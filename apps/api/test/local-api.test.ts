import {
  addDays,
  archiveDayResponseSchema,
  archiveResponseSchema,
  dailyBinairoResponseSchema,
  dayResponseSchema,
  GAMES,
  nativeAttachConfirmResponseSchema,
  nativeSessionResponseSchema,
  recordFor,
  streakResponseSchema,
} from "@miolos/core";
import { isValidBinairoSolution } from "@miolos/games/binairo";
import { spawn, spawnSync, type ChildProcess } from "node:child_process";
import { fileURLToPath } from "node:url";
import { afterAll, beforeAll, describe, expect, it } from "vitest";

const script = fileURLToPath(
  new URL("../scripts/local-api.ts", import.meta.url),
);

let server: ChildProcess;
let base = "";
let log = "";

beforeAll(async () => {
  server = spawn(process.execPath, [script], {
    env: { ...process.env, PORT: "0" },
  });
  base = await new Promise<string>((resolve, reject) => {
    const read = (chunk: Buffer) => {
      log += chunk.toString();
      const url = /local API on (\S+)/.exec(log)?.[1];
      if (url !== undefined) {
        resolve(url);
      }
    };
    server.stdout?.on("data", read);
    server.stderr?.on("data", read);
    server.on("exit", () => reject(new Error(log)));
  });
}, 90_000);

afterAll(() => {
  server.kill();
});

async function call(path: string, token?: string, body?: unknown) {
  const response = await fetch(`${base}${path}`, {
    method: body === undefined ? "GET" : "POST",
    headers: {
      "x-miolos-app": "android/0.1.0",
      ...(token === undefined ? {} : { authorization: `Bearer ${token}` }),
      ...(body === undefined ? {} : { "content-type": "application/json" }),
    },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const json: unknown = await response.json().catch(() => undefined);
  return { status: response.status, json };
}

describe("the local API the app is driven against", () => {
  it("T-API-S1008 answers a full day: mint, play, and the same game twice still counts once", async () => {
    const mint = await call("/session/native", undefined, {});
    const { sessionToken } = nativeSessionResponseSchema.parse(mint.json);

    for (const game of GAMES) {
      expect((await call(`/daily/${game}`)).status).toBe(200);
    }

    const daily = dailyBinairoResponseSchema.parse(
      (await call("/daily/binairo")).json,
    );
    const open = daily.givens.filter((cell) => cell === null);
    expect(open).toHaveLength(2);
    const grid = daily.givens.map((cell) => cell ?? 1);
    expect(isValidBinairoSolution(grid)).toBe(true);

    const completion = {
      game: "binairo",
      date: daily.date,
      grid,
      elapsedMs: 5000,
      hintsUsed: 0,
    };
    const first = await call("/completions", sessionToken, completion);
    const second = await call("/completions", sessionToken, completion);
    expect([first.json, second.json]).toMatchObject([
      { recorded: true },
      { recorded: false },
    ]);

    const streak = streakResponseSchema.parse(
      (await call("/streak", sessionToken)).json,
    );
    expect(streak.streak).toBe(1);
    expect(
      dayResponseSchema.parse((await call("/day", sessionToken)).json).date,
    ).toBe(daily.date);
    expect((await call("/__local/summary")).json).toEqual({
      users: 1,
      completions: 1,
      streak,
    });

    expect(log).toContain("GET /daily/binairo 200\n");
    expect(log).not.toContain(sessionToken);
  });

  it("T-API-S1226 serves an archive of yesterday, two days ago and days a month and a year back, every game in each", async () => {
    const { date: today } = dailyBinairoResponseSchema.parse(
      (await call("/daily/binairo")).json,
    );
    const { dates } = archiveResponseSchema.parse(
      (await call("/archive")).json,
    );
    expect(dates).toEqual([-1, -2, -40, -400].map((n) => addDays(today, n)));

    for (const date of dates) {
      expect(
        archiveDayResponseSchema.parse(
          (await call(`/archive/day?date=${date}`)).json,
        ),
      ).toEqual({ date, games: recordFor(GAMES, () => true) });
      for (const game of GAMES) {
        expect(
          (await call(`/archive/${game}?date=${date}`)).json,
        ).toMatchObject({ game, date });
      }
    }
  });

  it("T-API-S1285 hands over the sign-in code it did not send, and that code opens the account", async () => {
    expect((await call("/__local/mail")).status).toBe(404);
    const mint = await call("/session/native", undefined, {});
    const { sessionToken } = nativeSessionResponseSchema.parse(mint.json);

    const asked = await call("/attach/request-code", sessionToken, {
      email: "jogadora@example.com",
      recoveryConsent: true,
      reminderConsent: false,
    });
    expect(asked.status).toBe(200);
    const mail = (await call("/__local/mail")).json as { text: string };
    expect(mail).toMatchObject({ to: ["jogadora@example.com"] });
    const code = /^\d{8}$/m.exec(mail.text)?.[0];

    const confirmed = await call("/attach/confirm-code", sessionToken, {
      code,
    });
    expect(nativeAttachConfirmResponseSchema.parse(confirmed.json).merged).toBe(
      false,
    );
    expect((await call("/day", sessionToken)).status).toBe(401);
  });

  it("T-API-S1009 answers nothing while the network is cut, and answers again once restored", async () => {
    expect((await call("/__local/network?state=cut", "", {})).status).toBe(200);
    await expect(call("/app/status")).rejects.toThrow("fetch failed");
    expect((await call("/__local/summary")).status).toBe(200);

    await call("/__local/network?state=restored", "", {});
    expect((await call("/app/status")).status).toBe(200);
  });

  it.each([{ NODE_ENV: "production" as const }, { VERCEL: "1" }])(
    "T-API-S1010 refuses to run with %o",
    (env) => {
      const run = spawnSync(process.execPath, [script], {
        env: { ...process.env, PORT: "0", ...env },
        timeout: 30_000,
      });
      expect(run.status).toBe(1);
      expect(run.stdout.toString()).not.toContain("local API on");
    },
  );
});
