import * as SecureStore from "expo-secure-store";
import Storage from "expo-sqlite/kv-store";

import { aDay, NOON_TODAY, TODAY } from "./a-day";
import { changeAppState } from "./app-state";
import {
  API_URL,
  bearerOf,
  fakeApi,
  noAnswer,
  reply,
  TOKENS,
  type Route,
} from "./api";
import { finishedGame, recorded } from "./finished-game";
import { install, launch } from "./launch";

const OLD = "d".repeat(43);
const ADOPTED = "e".repeat(43);
const KEY = "miolos.session.api.example.test";
const SENT = "miolos:sign-in";
const REQUEST = {
  email: "jogadora@example.com",
  recoveryConsent: true,
  reminderConsent: true,
} as const;

const noSession = () => reply(401, { error: "no-session" });
const streakOf =
  (streak: number): Route =>
  () =>
    reply(200, { date: TODAY, streak, todayCounts: false });
const settle = (ms = 0) => jest.advanceTimersByTimeAsync(ms);

const signInModule = () =>
  jest.requireActual<typeof import("../src/account/sign-in")>(
    "../src/account/sign-in",
  );
const mark = () =>
  jest
    .requireActual<typeof import("../src/account/phone-account")>(
      "../src/account/phone-account",
    )
    .readPhoneAccount();
const signOutHere = () =>
  jest
    .requireActual<typeof import("../src/account/end-account")>(
      "../src/account/end-account",
    )
    .signOutHere();

async function phone(routes: Record<string, Route>) {
  const api = fakeApi({
    "/day": () => reply(200, aDay(TODAY)),
    "/streak": streakOf(0),
    "/attach/request-code": () => reply(200, { sent: true }),
    "/attach/confirm-code": () =>
      reply(200, { merged: true, sessionToken: ADOPTED }),
    "/session/native": (sent) =>
      sent.method === "DELETE"
        ? reply(200, { ended: true })
        : reply(200, {
            userId: "0f8fad5b-d9cb-469f-a165-70867728950e",
            created: true,
            sessionToken: TOKENS[0],
          }),
    ...routes,
  });
  await install();
  await SecureStore.setItemAsync(KEY, OLD);
  return { api, app: launch() };
}

const endings = (api: ReturnType<typeof fakeApi>) =>
  api.to("/session/native").filter(({ method }) => method === "DELETE");

beforeEach(() => {
  jest.useFakeTimers({ now: NOON_TODAY });
});

afterEach(() => {
  jest.restoreAllMocks();
  jest.useRealTimers();
});

describe("the code that was sent", () => {
  it("T-MOB-S1823 outlives the app for thirty minutes, and only a code that was sent", async () => {
    const { api } = await phone({});
    api.routes["/attach/request-code"] = () => reply(502, {});
    await signInModule().requestCode(REQUEST);
    expect(signInModule().readSentCode()).toBeUndefined();

    api.routes["/attach/request-code"] = () => reply(200, { sent: true });
    await expect(signInModule().requestCode(REQUEST)).resolves.toBe("sent");
    launch();
    expect(signInModule().readSentCode()).toEqual(REQUEST);

    jest.setSystemTime(NOON_TODAY.getTime() + 30 * 60_000 - 1);
    expect(signInModule().readSentCode()).toEqual(REQUEST);
    jest.setSystemTime(NOON_TODAY.getTime() + 30 * 60_000);
    expect(signInModule().readSentCode()).toBeUndefined();
  });

  it.each([
    ["too old", { ...REQUEST, sentAt: NOON_TODAY.getTime() - 30 * 60_000 }],
    ["unreadable", { email: REQUEST.email }],
  ])(
    "T-MOB-S1856 leaves no address on the phone once it is %s",
    async (_name, stored) => {
      await phone({});
      Storage.setItemSync(SENT, JSON.stringify(stored));
      expect(signInModule().readSentCode()).toBeUndefined();
      expect(Storage.getItemSync(SENT)).toBeNull();
    },
  );

  it("T-MOB-S1824 is forgotten when the new session is saved, never before", async () => {
    const { api } = await phone({});
    const { requestCode, signIn } = signInModule();
    await requestCode(REQUEST);
    for (const [status, error, end] of [
      [422, "wrong-code", "wrong"],
      [410, "invalid-or-expired", "expired"],
      [409, "sign-in-attached", "two-accounts"],
      [409, "confirm-conflict", "failed"],
      [409, "other-browser", "failed"],
      [500, "internal", "failed"],
      [401, "no-session", "failed"],
    ] as const) {
      api.routes["/attach/confirm-code"] = () => reply(status, { error });
      await expect(signIn("12345678")).resolves.toBe(end);
      expect(Storage.getItemSync(SENT)).not.toBeNull();
    }

    api.routes["/attach/confirm-code"] = () =>
      reply(200, { merged: false, sessionToken: ADOPTED });
    const write = jest
      .spyOn(SecureStore, "setItemAsync")
      .mockRejectedValue(new Error("full"));
    await expect(signIn("12345678")).resolves.toBe("attached");
    expect(Storage.getItemSync(SENT)).not.toBeNull();
    write.mockRestore();
    changeAppState("background");
    changeAppState("active");
    await settle();
    expect(Storage.getItemSync(SENT)).toBeNull();
  });

  it("T-MOB-S1825 is forgotten when the account turns out to have an e-mail", async () => {
    const { api } = await phone({
      "/attach/confirm-code": () =>
        reply(409, { error: "email-already-attached" }),
    });
    const { requestCode, signIn } = signInModule();
    await requestCode(REQUEST);
    api.routes["/attach/request-code"] = () => reply(409, {});
    await expect(requestCode(REQUEST)).resolves.toBe("already-attached");
    expect(Storage.getItemSync(SENT)).toBeNull();

    api.routes["/attach/request-code"] = () => reply(200, { sent: true });
    await requestCode(REQUEST);
    await expect(signIn("12345678")).resolves.toBe("already-attached");
    expect(Storage.getItemSync(SENT)).toBeNull();
  });
});

it("T-MOB-S1826 after a sign-in the phone keeps its games, sends what waited and reads the day, the streak and the settings again", async () => {
  const { api, app } = await phone({
    "/completions": recorded,
    "/account/game-settings/state": () => reply(200, { settings: null }),
  });
  app.writePlayRecord(finishedGame);
  app.storage
    .open()!
    .setItem(
      "miolos-settings-sync",
      JSON.stringify({ on: true, pending: false }),
    );
  await signInModule().signIn("12345678");
  await settle();

  const asNew = api.sent.filter((sent) => bearerOf(sent) === ADOPTED);
  expect(asNew.map(({ path }) => path)).toEqual(
    expect.arrayContaining([
      "/completions",
      "/day",
      "/streak",
      "/account/game-settings/state",
    ]),
  );
  expect(api.to("/completions")).toHaveLength(1);
  expect(app.readPlayRecord("binairo", finishedGame.date)).toMatchObject({
    concluded: true,
    pendingSync: false,
  });
  expect(mark()).toBe("signed-in");
});

describe("what the phone remembers of its account", () => {
  it("T-MOB-S1827 a signed-in account that ends elsewhere is said to have ended, whatever the next one plays, until a sign-in", async () => {
    const { api, app } = await phone({});
    await signInModule().signIn("12345678");
    api.routes["/day"] = (sent) =>
      bearerOf(sent) === ADOPTED ? noSession() : reply(200, aDay(TODAY));
    api.routes["/streak"] = (sent) =>
      bearerOf(sent) === ADOPTED ? noSession() : streakOf(0)(sent);
    await app.http.send(`${API_URL}/day`);
    await settle();
    expect(mark()).toBe("ended");

    api.routes["/streak"] = streakOf(1);
    api.routes["/day"] = () =>
      reply(200, aDay(TODAY, { binairo: { status: "completed" } }));
    app.refreshServerDay();
    await settle();
    expect(mark()).toBe("ended");

    await signInModule().signIn("12345678");
    expect(mark()).toBe("signed-in");
  });

  it("T-MOB-S1857 is signed in before anyone hears of the new account, and before its session is saved", async () => {
    await phone({});
    const seen: unknown[] = [];
    jest
      .requireActual<typeof import("../src/platform/session")>(
        "../src/platform/session",
      )
      .onAccountReplaced(() => seen.push(mark()));
    jest.spyOn(SecureStore, "setItemAsync").mockImplementation(() => {
      seen.push(mark());
      return Promise.resolve();
    });
    await signInModule().signIn("12345678");
    expect(seen).toEqual(["signed-in", "signed-in"]);
  });

  it.each([undefined, "settled", "ended"])(
    "T-MOB-S1858 remembers a confirm with no answer, and puts %s back after a refusal",
    async (before) => {
      const { api } = await phone({ "/attach/confirm-code": noAnswer });
      const { signIn } = signInModule();
      const restart = () => {
        launch();
        return mark();
      };
      if (before !== undefined) {
        Storage.setItemSync("miolos:account", JSON.stringify(before));
      }
      api.routes["/attach/confirm-code"] = () =>
        reply(422, { error: "wrong-code" });
      await signIn("12345678");
      expect(mark()).toBe(before);

      api.routes["/attach/confirm-code"] = noAnswer;
      await signIn("12345678");
      expect(restart()).toBe(before === "ended" ? "ended" : "entering");
    },
  );

  it("T-MOB-S1859 a session found dead after a confirm with no answer has ended, and one still alive has not", async () => {
    const { api, app } = await phone({
      "/attach/confirm-code": noAnswer,
      "/streak": streakOf(3),
    });
    await signInModule().signIn("12345678");
    await app.http.send(`${API_URL}/day`);
    await settle();
    expect(mark()).toBe("entering");

    api.routes["/day"] = (sent) =>
      bearerOf(sent) === OLD ? noSession() : reply(200, aDay(TODAY));
    await app.http.send(`${API_URL}/day`);
    await settle();
    expect(mark()).toBe("ended");
  });

  it("T-MOB-S1828 an account with no e-mail that ends is no news", async () => {
    const { api, app } = await phone({});
    api.routes["/day"] = (sent) =>
      bearerOf(sent) === OLD ? noSession() : reply(200, aDay(TODAY));
    await app.http.send(`${API_URL}/day`);
    await settle();
    expect(mark()).toBeUndefined();
  });
});

describe("signing out on this phone", () => {
  it.each([
    ["confirmed", () => reply(200, { ended: true })],
    ["already gone", noSession],
  ])(
    "T-MOB-S1829 %s: sends the finished games first, then wipes as a deletion does, and asks once",
    async (_name, route) => {
      const { api, app } = await phone({
        "/completions": recorded,
        "/session/native": (sent) =>
          sent.method === "DELETE" ? route() : noAnswer(),
      });
      app.writePlayRecord(finishedGame);
      app.storage.open()!.setItem("miolos-theme", "dark");
      app.storage.open()!.setItem("miolos:account", '"signed-in"');

      await expect(signOutHere()).resolves.toBe("out");

      expect(
        api.sent
          .filter(({ method }) => method !== "GET")
          .filter(({ path }) => path !== "/session")
          .slice(0, 2)
          .map((sent) => [sent.path, bearerOf(sent)]),
      ).toEqual([
        ["/completions", OLD],
        ["/session/native", OLD],
      ]);
      expect(endings(api).map(({ body }) => body)).toEqual([{ confirm: true }]);
      expect(app.readPlayRecord("binairo", finishedGame.date)).toBeUndefined();
      expect(mark()).toBeUndefined();
      expect(Storage.getItemSync("miolos-theme")).toBe("dark");
      expect(await SecureStore.getItemAsync(KEY)).toBeNull();
    },
  );

  it.each([
    ["in the store", false],
    ["in memory alone", true],
  ])(
    "T-MOB-S1830 stays signed in while a finished game waits %s",
    async (_name, inMemory) => {
      const { api, app } = await phone({ "/completions": noAnswer });
      if (inMemory) {
        await app.flushPendingCompletions(finishedGame);
      } else {
        app.writePlayRecord(finishedGame);
      }
      await expect(signOutHere()).resolves.toBe("failed");

      expect(endings(api)).toHaveLength(0);
      expect(await SecureStore.getItemAsync(KEY)).toBe(OLD);
    },
  );

  it.each([
    ["no e-mail", () => reply(409, { error: "no-email" }), "no-email"],
    ["a server fault", () => reply(500, {}), "failed"],
    ["no answer", noAnswer, "failed"],
    ["another refusal", () => reply(401, { error: "forbidden" }), "failed"],
  ] as const)(
    "T-MOB-S1831 wipes nothing after %s",
    async (_name, route, end) => {
      const { app } = await phone({
        "/session/native": (sent) =>
          sent.method === "DELETE" ? route() : noAnswer(),
      });
      app.writePlayRecord({ ...finishedGame, pendingSync: false });
      await expect(signOutHere()).resolves.toBe(end);

      expect(app.readPlayRecord("binairo", finishedGame.date)).toBeDefined();
      expect(await SecureStore.getItemAsync(KEY)).toBe(OLD);
    },
  );

  const play = (app: ReturnType<typeof launch>) => {
    app.writePlayRecord({ ...finishedGame, pendingSync: false });
    app.storage.open()!.setItem("miolos:account", '"signed-in"');
  };
  const dead: Route = (sent) =>
    bearerOf(sent) === OLD ? noSession() : reply(200, aDay(TODAY));

  it.each([
    ["in the same run", (app: ReturnType<typeof launch>) => app],
    ["after a restart", launch],
  ])(
    "T-MOB-S1860 when the answer is lost and the session is found dead %s, the phone is wiped as a sign-out does",
    async (_name, next) => {
      const { api, app } = await phone({});
      play(app);
      const mint = api.routes["/session/native"]!;
      api.routes["/session/native"] = noAnswer;
      await expect(signOutHere()).resolves.toBe("failed");
      expect(mark()).toBe("leaving");
      expect(app.readPlayRecord("binairo", finishedGame.date)).toBeDefined();

      Object.assign(api.routes, { "/session/native": mint, "/day": dead });
      const now = next(app);
      await now.http.send(`${API_URL}/day`);
      await settle();

      expect(now.readPlayRecord("binairo", finishedGame.date)).toBeUndefined();
      expect(mark()).toBeUndefined();
      expect(await SecureStore.getItemAsync(KEY)).toBe(TOKENS[0]);
      expect(api.to("/session/native").map(({ method }) => method)).toEqual([
        "DELETE",
        "POST",
      ]);
    },
  );

  it("T-MOB-S1869 a sign-out that never arrived is forgotten once the account answers", async () => {
    const { api, app } = await phone({ "/session/native": noAnswer });
    play(app);
    await expect(signOutHere()).resolves.toBe("failed");
    expect(mark()).toBe("leaving");

    await app.http.send(`${API_URL}/day`);
    expect(mark()).toBe("signed-in");
    expect(app.readPlayRecord("binairo", finishedGame.date)).toBeDefined();
    expect(endings(api)).toHaveLength(1);
  });

  it("T-MOB-S1861 a game finished after a sign-out with no answer is never wiped: it goes to the next account", async () => {
    const { api, app } = await phone({
      "/completions": (sent) =>
        bearerOf(sent) === OLD ? noSession() : recorded(),
    });
    play(app);
    const mint = api.routes["/session/native"]!;
    api.routes["/session/native"] = noAnswer;
    await signOutHere();
    api.routes["/session/native"] = mint;

    app.writePlayRecord(finishedGame);
    await app.flushPendingCompletions();
    expect(api.to("/completions").map(bearerOf)).toEqual([OLD, TOKENS[0]]);
    expect(app.readPlayRecord("binairo", finishedGame.date)).toMatchObject({
      pendingSync: false,
    });
    expect(mark()).toBe("ended");
  });

  it.each([
    [() => reply(403, { error: "cross-site" }), "signed-in"],
    [() => reply(409, { error: "no-email" }), "settled"],
  ])(
    "T-MOB-S1862 a refused sign-out leaves no trace of it: %#",
    async (route, after) => {
      const { app } = await phone({ "/session/native": route });
      play(app);
      await signOutHere();
      expect(mark()).toBe(after);
    },
  );
});
