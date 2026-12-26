import * as SecureStore from "expo-secure-store";

import { changeAppState } from "./app-state";
import {
  API_URL,
  bearerOf,
  fakeApi,
  held,
  noAnswer,
  reply,
  SESSION,
  TOKENS,
  type Route,
} from "./api";
import { finishedGame, recorded } from "./finished-game";
import { install, launch } from "./launch";

const [FIRST, SECOND] = TOKENS as [string, string];
const DEAD = "d".repeat(43);
const KEY = "miolos.session.api.example.test";

const ok = () => reply(200, {});
const noSession = () => reply(401, { error: "no-session" });
const refusesDead: Route = (sent) =>
  bearerOf(sent) === DEAD ? noSession() : reply(200, SESSION);

let readToken: jest.SpiedFunction<typeof SecureStore.getItemAsync>;
let writeToken: jest.SpiedFunction<typeof SecureStore.setItemAsync>;

const get = (app: ReturnType<typeof launch>, path: string) =>
  app.http.send(`${API_URL}${path}`);

async function installWith(token: string) {
  await install();
  await SecureStore.setItemAsync(KEY, token);
  writeToken.mockClear();
  return launch();
}

beforeEach(() => {
  jest.useFakeTimers();
  readToken = jest.spyOn(SecureStore, "getItemAsync");
  writeToken = jest.spyOn(SecureStore, "setItemAsync");
});

afterEach(() => {
  jest.restoreAllMocks();
});

describe("where the token comes from", () => {
  it("T-MOB-S1143 mints one account for every request of a first launch", async () => {
    const api = fakeApi({ "/day": ok, "/streak": ok, "/completions": ok });
    const app = await install();

    await Promise.all(
      ["/day", "/streak", "/day"].map((path) => get(app, path)),
    );
    await get(app, "/completions");

    expect(api.to("/session/native")).toHaveLength(1);
    expect(api.sent).toHaveLength(5);
    expect(new Set(api.sent.slice(1).map(bearerOf))).toEqual(new Set([FIRST]));
    expect(writeToken.mock.calls).toEqual([
      [KEY, FIRST, { keychainAccessible: SecureStore.AFTER_FIRST_UNLOCK }],
    ]);
  });

  it("T-MOB-S1144 uses the stored token after a restart, and reads it once", async () => {
    const api = fakeApi({ "/day": ok });
    const app = await installWith(SECOND);

    await Promise.all([get(app, "/day"), get(app, "/day")]);
    await get(app, "/day");

    expect(api.to("/session/native")).toHaveLength(0);
    expect(api.sent.map(bearerOf)).toEqual([SECOND, SECOND, SECOND]);
    expect(readToken).toHaveBeenCalledTimes(1);
  });

  it("T-MOB-S1145 never mints on a read that throws, and reads again", async () => {
    const api = fakeApi({ "/day": ok });
    const app = await installWith(SECOND);
    readToken.mockRejectedValueOnce(new Error("locked"));

    await expect(get(app, "/day")).rejects.toThrow("locked");
    expect(api.sent).toEqual([]);
    expect(app.lifecycle.isOnline()).toBe(true);

    await get(app, "/day");
    expect(api.sent.map(bearerOf)).toEqual([SECOND]);
  });

  it("T-MOB-S1146 keeps the run going on a token it could not write", async () => {
    const api = fakeApi({ "/day": ok });
    const app = await install();
    writeToken.mockRejectedValue(new Error("full"));

    await get(app, "/day");
    await get(app, "/day");

    expect(api.to("/session/native")).toHaveLength(1);
    expect(api.to("/day").map(bearerOf)).toEqual([FIRST, FIRST]);
  });

  it.each(["the next request", "the return to the app"])(
    "T-MOB-S1188 writes an unsaved token again on %s, and then stops",
    async (moment) => {
      const again = async (app: ReturnType<typeof launch>) => {
        if (moment === "the next request") {
          await get(app, "/day");
        } else {
          changeAppState("background");
          changeAppState("active");
          await jest.advanceTimersByTimeAsync(0);
        }
      };
      fakeApi({ "/day": ok });
      const app = await install();
      writeToken.mockRejectedValueOnce(new Error("full"));

      await get(app, "/day");
      expect(writeToken).toHaveBeenCalledTimes(1);
      await again(app);
      expect(writeToken).toHaveBeenCalledTimes(2);
      expect(writeToken).toHaveBeenLastCalledWith(
        KEY,
        FIRST,
        expect.anything(),
      );
      await again(app);
      expect(writeToken).toHaveBeenCalledTimes(2);
    },
  );
});

describe("who gets the token", () => {
  it("T-MOB-S1147 sends it only under our own address", async () => {
    const api = fakeApi({ "/day": ok });
    const app = await installWith(SECOND);

    for (const url of [
      `${API_URL}.evil.test/day`,
      `${API_URL}evil.test/day`,
      "https://evil.test/https://api.example.test/day",
      API_URL.replace("https", "http") + "/day",
    ]) {
      await app.http.send(url);
    }
    expect(api.sent.map(bearerOf)).toEqual(Array(4).fill(undefined));

    await get(app, "/day");
    expect(bearerOf(api.sent.at(-1)!)).toBe(SECOND);
  });

  it("T-MOB-S1148 asks public paths with no token and no account", async () => {
    const api = fakeApi({});
    const app = await install();

    const paths = [
      "/app/status",
      "/hints",
      "/daily/sudoku",
      "/daily/termo",
      "/archive",
      "/archive/day?date=2026-12-20",
      "/archive/termo?date=2026-12-20",
    ];
    for (const path of paths) {
      await get(app, path);
    }

    expect(api.sent.map(({ path }) => path)).toEqual(paths);
    expect(api.sent.map(bearerOf)).toEqual(paths.map(() => undefined));

    await get(app, "/daily/sudoku/x");
    expect(bearerOf(api.sent.at(-1)!)).toBe(FIRST);
  });
});

it("T-MOB-S1147a keeps one token per API", async () => {
  const other = "https://other.test:8787";
  const api = fakeApi({ "/day": ok });
  api.routes[`${other}/session/native`] = api.mint;
  api.routes[`${other}/day`] = ok;
  await installWith(SECOND);

  const app = launch();
  process.env.EXPO_PUBLIC_API_URL = other;
  await app.http.send(`${other}/day`);

  expect(api.sent.map(bearerOf)).toEqual([undefined, FIRST]);
  expect(await SecureStore.getItemAsync(KEY)).toBe(SECOND);
  expect(await SecureStore.getItemAsync("miolos.session.other.test_8787")).toBe(
    FIRST,
  );
});

describe("a refused token", () => {
  it("T-MOB-S1149 is replaced once, and the request goes again once", async () => {
    const api = fakeApi({ "/day": refusesDead });
    const app = await installWith(DEAD);

    const response = await get(app, "/day");

    expect(response.status).toBe(200);
    expect(api.to("/day").map(bearerOf)).toEqual([DEAD, FIRST]);
    expect(api.to("/session/native")).toHaveLength(1);
    expect(await SecureStore.getItemAsync(KEY)).toBe(FIRST);
  });

  it.each([
    ["an HTML page", 401, "<html>Authentication Required</html>"],
    ["another code", 401, { error: "forbidden" }],
    ["another status", 403, { error: "no-session" }],
  ])("T-MOB-S1150 stays on %s", async (_name, status, body) => {
    const api = fakeApi({ "/day": () => reply(status, body) });
    const app = await installWith(SECOND);

    expect((await get(app, "/day")).status).toBe(status);

    expect(api.to("/day")).toHaveLength(1);
    expect(api.to("/session/native")).toHaveLength(0);
    expect(await SecureStore.getItemAsync(KEY)).toBe(SECOND);
  });

  it.each(["at first launch", "after a dead one"])(
    "T-MOB-S1151 is never replaced when it was minted in this run: %s",
    async (when) => {
      const api = fakeApi({ "/day": noSession });
      const app =
        when === "at first launch" ? await install() : await installWith(DEAD);

      for (let request = 0; request < 3; request += 1) {
        const response = await get(app, "/day");
        expect(response.status).toBe(401);
        await expect(response.json()).resolves.toEqual({ error: "no-session" });
      }

      expect(api.to("/session/native")).toHaveLength(1);
      expect(await SecureStore.getItemAsync(KEY)).toBe(FIRST);
    },
  );

  it("T-MOB-S1190 is replaced once for many requests, a late refusal included", async () => {
    const late = held();
    const api = fakeApi({
      "/day": refusesDead,
      "/streak": refusesDead,
      "/medals": (sent) => (bearerOf(sent) === DEAD ? late.route() : ok()),
    });
    const app = await installWith(DEAD);

    const slow = get(app, "/medals");
    const quick = await Promise.all([get(app, "/day"), get(app, "/streak")]);
    expect(quick.map(({ status }) => status)).toEqual([200, 200]);
    late.resolve(noSession());

    expect((await slow).status).toBe(200);
    expect(api.to("/medals").map(bearerOf)).toEqual([DEAD, FIRST]);
    expect(api.to("/session/native")).toHaveLength(1);
  });

  it("T-MOB-S1191 stays stored while no other can be minted", async () => {
    const api = fakeApi({
      "/day": refusesDead,
      "/session/native": () => reply(500, {}),
    });
    const app = await installWith(DEAD);

    expect((await get(app, "/day")).status).toBe(503);
    expect(await SecureStore.getItemAsync(KEY)).toBe(DEAD);

    api.routes["/session/native"] = noAnswer;
    await expect(get(app, "/day")).rejects.toThrow("offline");

    api.routes["/session/native"] = api.mint;
    expect((await get(app, "/day")).status).toBe(200);
  });
});

describe("a mint that fails", () => {
  it("T-MOB-S1153 is tried again by the next request, once there is a network", async () => {
    const api = fakeApi({ "/day": ok, "/session/native": noAnswer });
    const app = await install();

    await expect(get(app, "/day")).rejects.toThrow("offline");
    expect(app.lifecycle.isOnline()).toBe(false);
    expect(api.to("/day")).toHaveLength(0);

    api.routes["/session/native"] = api.mint;
    await get(app, "/day");
    expect(api.to("/day").map(bearerOf)).toEqual([FIRST]);
  });

  it.each([
    ["500", 500, {}],
    ["404", 404, {}],
    ["422", 422, {}],
    ["200 of another shape", 200, { sessionToken: "short" }],
  ])(
    "T-MOB-S1189 answers 503 on a %s, so a finished game stays queued",
    async (_name, status, body) => {
      const log = jest.spyOn(console, "error").mockImplementation(() => {});
      const api = fakeApi({ "/session/native": () => reply(status, body) });
      const app = await install();
      app.writePlayRecord(finishedGame);

      expect((await get(app, "/day")).status).toBe(503);
      expect(app.lifecycle.isOnline()).toBe(true);
      await app.flushPendingCompletions();

      expect(app.listPendingRecords()).toEqual([finishedGame]);
      expect(api.to("/completions")).toHaveLength(0);
      expect(log).not.toHaveBeenCalled();
    },
  );
});

it("T-MOB-S1154 lands a queued game on the new account, once", async () => {
  const api = fakeApi({
    "/session": refusesDead,
    "/completions": (sent) =>
      bearerOf(sent) === DEAD ? noSession() : recorded(),
  });
  const app = await installWith(DEAD);
  app.writePlayRecord(finishedGame);

  await app.flushPendingCompletions();
  await app.flushPendingCompletions();

  expect(api.to("/completions").map(bearerOf)).toEqual([FIRST]);
  expect(api.to("/session/native")).toHaveLength(1);
  expect(app.readPlayRecord("binairo", finishedGame.date)).toEqual({
    ...finishedGame,
    pendingSync: false,
    syncOutcome: "recorded",
  });
});

it("T-MOB-S1152 never puts the token in the console, whatever fails", async () => {
  const consoles = (["log", "info", "warn", "error", "debug"] as const).map(
    (level) => jest.spyOn(console, level).mockImplementation(() => {}),
  );
  const api = fakeApi({ "/day": noSession });
  const app = await installWith(DEAD);
  writeToken.mockRejectedValue(new Error("full"));
  app.writePlayRecord(finishedGame);

  const failures: unknown[] = [];
  await get(app, "/day");
  for (const route of [noAnswer, () => reply(500, "<html>"), noSession]) {
    for (const path of ["/session", "/completions", "/day"]) {
      api.routes[path] = route;
    }
    await app.flushPendingCompletions();
    await get(app, "/day").catch((error: unknown) => failures.push(error));
  }
  api.routes["/completions"] = () => reply(422, {});
  await app.flushPendingCompletions();

  const said = [...consoles.flatMap(({ mock }) => mock.calls), ...failures];
  expect(said.length).toBeGreaterThan(1);
  const text = said.map((entry) => String(entry)).join("\n");
  expect(text).not.toContain(DEAD);
  expect(text).not.toContain(FIRST);
  expect(text).not.toContain("Bearer");
});
