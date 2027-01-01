import * as SecureStore from "expo-secure-store";

import { changeAppState } from "./app-state";
import {
  API_URL,
  bearerOf,
  fakeApi,
  held,
  noAnswer,
  reply,
  TOKENS,
  type Route,
} from "./api";
import { finishedGame, recorded } from "./finished-game";
import { install, launch } from "./launch";

const [MINTED] = TOKENS as [string];
const OLD = "d".repeat(43);
const ADOPTED = "e".repeat(43);
const KEY = "miolos.session.api.example.test";
const CONFIRM = "/attach/confirm-code";
const CODE = "12345678";

const ok = () => reply(200, {});
const noSession = () => reply(401, { error: "no-session" });
const adopted = () => reply(200, { merged: true, sessionToken: ADOPTED });
const refuses =
  (...dead: readonly string[]): Route =>
  (sent) =>
    dead.includes(bearerOf(sent)!) ? noSession() : ok();

type App = ReturnType<typeof launch>;
const get = (app: App, path: string) => app.http.send(`${API_URL}${path}`);
const settle = () => jest.advanceTimersByTimeAsync(0);

const session = () =>
  jest.requireActual<typeof import("../src/platform/session")>(
    "../src/platform/session",
  );
const exchange = (saved = jest.fn()) => session().exchangeSession(CODE, saved);

async function installWith(token: string) {
  await install();
  await SecureStore.setItemAsync(KEY, token);
  return launch();
}

beforeEach(() => {
  jest.useFakeTimers();
});

afterEach(() => {
  jest.restoreAllMocks();
  jest.useRealTimers();
});

describe("the phone takes the session of another account", () => {
  it("T-MOB-S1814 asks with the old session once, and keeps the new one through a restart", async () => {
    const api = fakeApi({ "/day": ok, [CONFIRM]: adopted });
    const app = await installWith(OLD);
    const replaced = jest.fn();
    session().onAccountReplaced(replaced);
    const saved = jest.fn(async () => {
      expect(await SecureStore.getItemAsync(KEY)).toBe(ADOPTED);
    });

    await expect(exchange(saved)).resolves.toEqual({ merged: true });
    expect(saved).toHaveBeenCalledTimes(1);
    expect(replaced).toHaveBeenCalledTimes(1);
    expect(api.to(CONFIRM)).toEqual([
      expect.objectContaining({ method: "POST", body: { code: CODE } }),
    ]);
    await get(app, "/day");
    await get(launch(), "/day");

    const [first, ...rest] = api.sent.map(bearerOf);
    expect(first).toBe(OLD);
    expect(new Set(rest)).toEqual(new Set([ADOPTED]));
    expect(api.to("/day")).toHaveLength(2);
    expect(api.to("/session/native")).toHaveLength(0);
  });

  it("T-MOB-S1815 waits for the requests already out, and holds the new ones until it has the new session", async () => {
    const stats = held();
    const confirm = held();
    const api = fakeApi({
      "/stats": stats.route,
      "/day": ok,
      [CONFIRM]: confirm.route,
    });
    const app = await installWith(OLD);
    const early = get(app, "/stats");
    await settle();

    const swap = exchange();
    const late = get(app, "/day");
    await settle();
    expect(api.to(CONFIRM)).toHaveLength(0);

    stats.resolve(reply(200, { mine: true }));
    await settle();
    expect(await early).toMatchObject({ status: 200 });
    expect(api.to(CONFIRM).map(bearerOf)).toEqual([OLD]);
    expect(api.to("/day")).toHaveLength(0);

    confirm.resolve(adopted());
    await swap;
    expect((await late).status).toBe(200);
    expect(api.to("/day").map(bearerOf)).toEqual([ADOPTED]);
  });

  it("T-MOB-S1816 does not wait for itself when a request out finds its session dead", async () => {
    const day = held();
    const api = fakeApi({
      "/day": (sent) => (bearerOf(sent) === OLD ? day.route() : ok()),
      [CONFIRM]: adopted,
    });
    const app = await installWith(OLD);
    const early = get(app, "/day");
    await settle();
    const swap = exchange();
    day.resolve(noSession());

    await expect(swap).resolves.toEqual({ merged: true });
    expect((await early).status).toBe(200);
    expect(api.to("/day").map(bearerOf)).toEqual([OLD, MINTED]);
    expect(api.to(CONFIRM).map(bearerOf)).toEqual([MINTED]);
  });

  it("T-MOB-S1817 a game finished during the swap reaches the new account, and it alone", async () => {
    const confirm = held();
    const api = fakeApi({
      "/completions": recorded,
      [CONFIRM]: confirm.route,
    });
    const app = await installWith(OLD);
    const swap = exchange();
    app.writePlayRecord(finishedGame);
    const flush = app.flushPendingCompletions(finishedGame);
    await settle();
    expect(api.to("/completions")).toHaveLength(0);

    confirm.resolve(adopted());
    await swap;
    await flush;
    await app.flushPendingCompletions();

    expect(api.to("/completions").map(bearerOf)).toEqual([ADOPTED]);
    expect(app.listPendingRecords()).toEqual([]);
  });

  it("T-MOB-S1818 uses a session it could not save, and says it is saved only when it is", async () => {
    const api = fakeApi({ "/day": ok, [CONFIRM]: adopted });
    const app = await installWith(OLD);
    const saved = jest.fn();
    jest
      .spyOn(SecureStore, "setItemAsync")
      .mockRejectedValueOnce(new Error("full"));

    await expect(exchange(saved)).resolves.toEqual({ merged: true });
    expect(saved).not.toHaveBeenCalled();
    changeAppState("background");
    changeAppState("active");
    await settle();

    expect(saved).toHaveBeenCalledTimes(1);
    expect(await SecureStore.getItemAsync(KEY)).toBe(ADOPTED);
    await get(app, "/day");
    expect(bearerOf(api.sent.at(-1)!)).toBe(ADOPTED);
    expect(saved).toHaveBeenCalledTimes(1);
  });
});

describe("the one new account of a run", () => {
  it.each([
    ["no answer", noAnswer],
    ["a 500", () => reply(500, {})],
    ["a 200 it cannot read", () => reply(200, { merged: true })],
    ["a 401", noSession],
  ])(
    "T-MOB-S1819 is given back to a fresh install after %s",
    async (_name, route) => {
      const api = fakeApi({ "/day": ok, [CONFIRM]: route });
      const app = await install();
      await get(app, "/day");

      await expect(exchange()).resolves.toBeUndefined();
      api.routes["/day"] = refuses(MINTED);
      expect((await get(app, "/day")).status).toBe(200);
      expect(bearerOf(api.sent.at(-1)!)).toBe(TOKENS[1]);
      expect(session().sessionWasLost()).toBe(true);
    },
  );

  it.each([
    [422, "wrong-code"],
    [410, "invalid-or-expired"],
    [409, "sign-in-attached"],
  ])(
    "T-MOB-S1820 a %i %s leaves the session and the run as they were",
    async (status, error) => {
      const api = fakeApi({
        "/day": ok,
        [CONFIRM]: () => reply(status, { error }),
      });
      const app = await install();
      await get(app, "/day");
      const replaced = jest.fn();
      session().onAccountReplaced(replaced);

      const end = await exchange();
      expect(end).toMatchObject({ refused: { status } });
      expect(replaced).not.toHaveBeenCalled();
      expect(await SecureStore.getItemAsync(KEY)).toBe(MINTED);
      await get(app, "/day");
      expect(bearerOf(api.sent.at(-1)!)).toBe(MINTED);

      api.routes["/day"] = noSession;
      expect((await get(app, "/day")).status).toBe(401);
      expect(api.to("/session/native")).toHaveLength(1);
    },
  );

  it("T-MOB-S1821 is given back by a sign-in, for when that account ends elsewhere", async () => {
    const api = fakeApi({ "/day": refuses(ADOPTED), [CONFIRM]: adopted });
    const app = await install();
    await get(app, "/day");
    await exchange();
    expect(session().sessionWasLost()).toBe(false);

    expect((await get(app, "/day")).status).toBe(200);
    expect(api.to("/day").map(bearerOf)).toEqual([MINTED, ADOPTED, TOKENS[1]]);
    expect(session().sessionWasLost()).toBe(true);
  });
});

it("T-MOB-S1822 a swap and a deletion refuse each other", async () => {
  const confirm = held();
  const deletion = held();
  const api = fakeApi({
    [CONFIRM]: confirm.route,
    "/account/delete": deletion.route,
    "/day": noAnswer,
    "/streak": noAnswer,
  });
  await installWith(OLD);
  const { deleteAccountHere } = jest.requireActual<
    typeof import("../src/account/end-account")
  >("../src/account/end-account");

  const swap = exchange();
  await expect(deleteAccountHere()).resolves.toBe("failed");
  await expect(exchange()).resolves.toBeUndefined();
  expect(api.to("/account/delete")).toHaveLength(0);
  confirm.resolve(reply(422, { error: "wrong-code" }));
  await swap;

  const ended = deleteAccountHere();
  await expect(exchange()).resolves.toBeUndefined();
  await expect(deleteAccountHere()).resolves.toBe("failed");
  deletion.resolve(reply(200, { deleted: true }));
  await expect(ended).resolves.toBe("deleted");
  expect(api.to(CONFIRM)).toHaveLength(1);
  expect(api.to("/account/delete")).toHaveLength(1);
});
