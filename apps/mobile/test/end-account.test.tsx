import type { BinairoPlayRecord } from "@miolos/play/play/play-record";
import { messages } from "@miolos/play/i18n";
import {
  act,
  fireEvent,
  renderHook,
  screen,
} from "@testing-library/react-native";
import { useIsFocused } from "expo-router";
import * as SecureStore from "expo-secure-store";
import Storage from "expo-sqlite/kv-store";

import { copy } from "../src/copy";
import { aDay, NOON_TODAY, TODAY } from "./a-day";
import { statsOf } from "./a-stats";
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
import { changeAppState } from "./app-state";
import { finishedGame, recorded } from "./finished-game";
import { install, launch } from "./launch";
import { answers, open, wait } from "./open-screen";

jest.setTimeout(60_000);

const [NEXT] = TOKENS as [string];
const OLD = "d".repeat(43);
const KEY = "miolos.session.api.example.test";

const deleted = answers({ deleted: true });
const noSession: Route = () => reply(401, { error: "no-session" });
const older: BinairoPlayRecord = { ...finishedGame, date: "2026-12-23" };

const deleteHere = () =>
  jest
    .requireActual<typeof import("../src/account/end-account")>(
      "../src/account/end-account",
    )
    .deleteAccountHere();

async function signedIn(routes: Record<string, Route>) {
  const api = fakeApi({
    "/account/delete": deleted,
    "/day": answers(aDay(TODAY)),
    "/streak": answers({ date: TODAY, streak: 5, todayCounts: false }),
    ...routes,
  });
  await install();
  await SecureStore.setItemAsync(KEY, OLD);
  return { api, app: launch() };
}

const keys = () =>
  Array.from({ length: Storage.getLengthSync() }, (_, index) =>
    Storage.getKeyByIndexSync(index),
  );

beforeEach(() => {
  jest.useFakeTimers({ now: NOON_TODAY });
  jest.mocked(useIsFocused).mockReturnValue(true);
});

afterEach(() => {
  jest.restoreAllMocks();
  jest.useRealTimers();
});

describe("what the phone keeps of a deleted account", () => {
  it.each([
    ["deleted", deleted],
    ["gone", noSession],
  ] as const)(
    "T-MOB-S1420 %s: nothing of its games, and still the choices of the phone",
    async (outcome, route) => {
      const { api, app } = await signedIn({ "/account/delete": route });
      const mine = {
        "miolos-settings": JSON.stringify({ showClock: false }),
        "miolos-theme": "dark",
        "miolos-haptics": "off",
        "miolos-minesweeper": "{}",
      };
      for (const [key, value] of Object.entries({
        ...mine,
        "miolos-settings-sync": JSON.stringify({ on: true, pending: true }),
        "miolos:day": JSON.stringify(aDay(TODAY)),
        "miolos:daily:termo": "{}",
        "miolos:write-probe": "x",
      })) {
        app.storage.open()!.setItem(key, value);
      }
      app.writePlayRecord(finishedGame);
      app.writePlayRecord({ ...older, pendingSync: false });

      api.routes["/day"] = noAnswer;
      await expect(deleteHere()).resolves.toBe(outcome);

      expect(keys().sort()).toEqual(Object.keys(mine).sort());
      expect(Storage.getItemSync("miolos-theme")).toBe("dark");
      expect(app.readPlayRecord("binairo", finishedGame.date)).toBeUndefined();
      expect(api.to("/account/delete").map(bearerOf)).toEqual([OLD]);
    },
  );

  it.each([
    ["a server fault", () => reply(500, {})],
    ["no answer", noAnswer],
    ["another refusal", () => reply(401, { error: "forbidden" })],
  ])("T-MOB-S1421 keeps everything after %s", async (_name, route) => {
    const { api, app } = await signedIn({ "/account/delete": route });
    app.writePlayRecord(finishedGame);

    await expect(deleteHere()).resolves.toBe("failed");

    expect(app.listPendingRecords()).toEqual([finishedGame]);
    expect(await SecureStore.getItemAsync(KEY)).toBe(OLD);
    await app.http.send(`${API_URL}/streak`);
    expect(bearerOf(api.sent.at(-1)!)).toBe(OLD);
    expect(api.to("/session/native")).toHaveLength(0);

    api.routes["/streak"] = (sent) =>
      bearerOf(sent) === OLD ? noSession(sent) : answers({})(sent);
    expect((await app.http.send(`${API_URL}/streak`)).status).toBe(200);
    expect(api.to("/session/native")).toHaveLength(1);
  });
});

describe("a deletion while other requests are out", () => {
  it("T-MOB-S1422 a late 200 for a finished game brings nothing back and reaches no other account", async () => {
    const post = held();
    const { api, app } = await signedIn({ "/completions": post.route });
    app.writePlayRecord(older);
    app.writePlayRecord(finishedGame);
    const stop = app.startCompletionSync();
    await wait();
    expect(api.to("/completions")).toHaveLength(1);

    await expect(deleteHere()).resolves.toBe("deleted");
    post.resolve(recorded());
    await wait(120_000);
    await app.flushPendingCompletions();

    expect(
      api.to("/completions").map((sent) => [bearerOf(sent), sent.body]),
    ).toEqual([[OLD, expect.objectContaining({ date: finishedGame.date })]]);
    expect(keys().filter((key) => key?.startsWith("miolos:play:"))).toEqual([]);
    stop();
  });

  it("T-MOB-S1423 a game refused because the account is already gone does not go to the next one", async () => {
    const deletion = held();
    const { api, app } = await signedIn({
      "/account/delete": deletion.route,
      "/session": noSession,
      "/completions": (sent) =>
        bearerOf(sent) === OLD ? noSession(sent) : recorded(),
    });
    app.writePlayRecord(finishedGame);

    const ended = deleteHere();
    await wait();
    await app.flushPendingCompletions();
    await app.http.send(`${API_URL}/day`);
    expect(api.to("/session/native")).toHaveLength(0);
    deletion.resolve(deleted(api.sent[0]!));
    await expect(ended).resolves.toBe("deleted");
    await wait(120_000);

    expect(api.to("/session/native")).toHaveLength(1);
    expect(new Set(api.to("/completions").map(bearerOf))).toEqual(
      new Set([OLD]),
    );
  });

  it("T-MOB-S1424 a refused deletion is never sent again on another account", async () => {
    const { api } = await signedIn({
      "/account/delete": (sent) =>
        bearerOf(sent) === OLD ? noSession(sent) : deleted(sent),
    });

    await expect(deleteHere()).resolves.toBe("gone");
    await wait();

    expect(api.to("/account/delete").map(bearerOf)).toEqual([OLD]);
    expect(api.to("/session/native")).toHaveLength(1);
    expect(await SecureStore.getItemAsync(KEY)).toBe(NEXT);
  });

  it("T-MOB-S1425 an answer that was out for the old account never reaches who asked", async () => {
    const late = held();
    const { app } = await signedIn({ "/stats": late.route });
    const asked = app.http.send(`${API_URL}/stats`);
    await wait();

    await deleteHere();
    late.resolve(reply(200, statsOf(3)));

    expect((await asked).status).toBe(503);
  });

  it("T-MOB-S1434 a finished game refused after the deletion does not wait for the next account", async () => {
    const late = held();
    const mint = held();
    const { api, app } = await signedIn({
      "/completions": late.route,
      "/session/native": mint.route,
    });
    const asked = app.http.send(`${API_URL}/completions`, { method: "POST" });
    await wait();
    await deleteHere();
    await wait();
    expect(api.to("/session/native")).toHaveLength(1);

    late.resolve(noSession(api.sent[0]!));
    await wait();
    mint.resolve(api.mint(api.sent[0]!));

    expect((await asked).status).toBe(503);
    expect(api.to("/completions").map(bearerOf)).toEqual([OLD]);
  });

  it("T-MOB-S1435 a request that starts as the session ends is not sent", async () => {
    const { api, app } = await signedIn({});
    await app.http.send(`${API_URL}/streak`);
    const { forgetSession } = jest.requireActual<
      typeof import("../src/platform/session")
    >("../src/platform/session");

    const asked = app.http.send(`${API_URL}/stats`);
    await forgetSession();

    expect((await asked).status).toBe(503);
    expect(api.to("/stats")).toHaveLength(0);
  });

  it("T-MOB-S1426 a deletion pressed while a dead session is replaced deletes the empty account that took its place, and does not claim the other one", async () => {
    const mint = held();
    const { api, app } = await signedIn({
      "/day": (sent) =>
        bearerOf(sent) === OLD ? noSession(sent) : answers(aDay(TODAY))(sent),
      "/session/native": mint.route,
    });
    const day = app.http.send(`${API_URL}/day`);
    await wait();
    const ended = deleteHere();
    await wait();
    expect(api.to("/account/delete")).toHaveLength(0);
    mint.resolve(api.mint(api.sent[0]!));

    await expect(ended).resolves.toBe("gone");
    expect((await day).status).not.toBe(401);
    expect(api.to("/account/delete").map(bearerOf)).toEqual([NEXT]);
  });
});

it("T-MOB-S1863 a deletion never claims an account this phone had already lost, not even after a restart", async () => {
  const { api, app } = await signedIn({
    "/day": (sent) =>
      bearerOf(sent) === OLD ? noSession(sent) : answers(aDay(TODAY))(sent),
  });
  Storage.setItemSync("miolos:account", '"signed-in"');
  await app.http.send(`${API_URL}/day`);
  await wait();
  launch();

  await expect(deleteHere()).resolves.toBe("gone");
  expect(api.to("/account/delete").map(bearerOf)).toEqual([NEXT]);
  await expect(deleteHere()).resolves.toBe("deleted");
});

describe("the token of a deleted account", () => {
  it("T-MOB-S1427 leaves the Keychain before another account is made", async () => {
    const { api, app } = await signedIn({});
    let erase: () => void = () => {};
    jest.spyOn(SecureStore, "deleteItemAsync").mockReturnValue(
      new Promise((resolve) => {
        erase = resolve;
      }),
    );
    const settled = jest.fn();
    const ended = deleteHere().then(settled);
    await wait();
    const next = app.http.send(`${API_URL}/streak`);
    await wait(1_000);
    expect(api.to("/session/native")).toHaveLength(0);
    expect(settled).not.toHaveBeenCalled();

    erase();
    await ended;
    expect((await next).status).toBe(200);
    expect(api.to("/session/native")).toHaveLength(1);
    expect(bearerOf(api.to("/streak").at(-1)!)).toBe(NEXT);
  });

  it("T-MOB-S1428 is not read back when it cannot be erased, not even with no network for the new one", async () => {
    const { api, app } = await signedIn({});
    jest
      .spyOn(SecureStore, "deleteItemAsync")
      .mockRejectedValue(new Error("locked"));
    api.routes["/session/native"] = noAnswer;

    await expect(deleteHere()).resolves.toBe("deleted");
    await wait();
    expect(api.to("/session/native").length).toBeGreaterThan(0);

    api.routes["/session/native"] = api.mint;
    await app.http.send(`${API_URL}/streak`);
    expect(bearerOf(api.sent.at(-1)!)).toBe(NEXT);
    expect(api.sent.filter((sent) => bearerOf(sent) === OLD)).toHaveLength(1);
    expect(await SecureStore.getItemAsync(KEY)).toBe(NEXT);
  });

  it("T-MOB-S1429 is not written again by a save that had failed", async () => {
    const api = fakeApi({
      "/account/delete": deleted,
      "/day": noAnswer,
      "/streak": noAnswer,
    });
    await install();
    const write = jest
      .spyOn(SecureStore, "setItemAsync")
      .mockRejectedValue(new Error("full"));
    await deleteHere();
    await wait();
    const written = write.mock.calls.filter(([, value]) => value === NEXT);
    changeAppState("background");
    changeAppState("active");
    await wait();

    expect(api.to("/account/delete").map(bearerOf)).toEqual([NEXT]);
    expect(write.mock.calls.filter(([, value]) => value === NEXT)).toHaveLength(
      written.length,
    );
    expect(write).toHaveBeenLastCalledWith(KEY, TOKENS[1], expect.anything());
  });

  it("T-MOB-S1436 is not written over the new one by a save that fails late", async () => {
    fakeApi({
      "/account/delete": deleted,
      "/day": noAnswer,
      "/streak": noAnswer,
    });
    const app = await install();
    const write = jest.spyOn(SecureStore, "setItemAsync");
    let fail: () => void = () => {};
    write.mockRejectedValueOnce(new Error("full")).mockReturnValueOnce(
      new Promise((_resolve, reject) => {
        fail = () => {
          reject(new Error("full"));
        };
      }),
    );
    await app.http.send(`${API_URL}/streak`).catch(() => {});
    await deleteHere();
    await wait();
    fail();
    await wait();
    changeAppState("background");
    changeAppState("active");
    await wait();

    expect(write.mock.calls.map(([, value]) => value)).toEqual([
      NEXT,
      NEXT,
      TOKENS[1],
    ]);
  });

  it("T-MOB-S1430 the account made after a deletion is not replaced in this run, and deleting again starts over", async () => {
    const api = fakeApi({ "/account/delete": deleted, "/day": noAnswer });
    const app = await install();
    await deleteHere();
    await wait();
    api.routes["/streak"] = noSession;
    expect((await app.http.send(`${API_URL}/streak`)).status).toBe(401);
    expect(api.to("/session/native")).toHaveLength(2);

    api.routes["/account/delete"] = noSession;
    api.routes["/streak"] = answers({});
    await expect(deleteHere()).resolves.toBe("gone");
    await app.http.send(`${API_URL}/streak`);
    expect(bearerOf(api.sent.at(-1)!)).toBe(TOKENS[2]);
  });
});

describe("Hoje under the deletion", () => {
  const { onboarding } = messages;
  const byAccount =
    (old: unknown, next: unknown): Route =>
    (sent) =>
      reply(200, bearerOf(sent) === OLD ? old : next);

  const openHoje = (routes: Record<string, Route> = {}) =>
    open({
      page: () =>
        jest.requireActual<typeof import("../src/hub/hoje")>("../src/hub/hoje")
          .Hoje,
      routes: {
        "/account/delete": deleted,
        "/day": byAccount(
          aDay(TODAY, { termo: { status: "completed" } }),
          aDay(TODAY, { termo: { status: "completed" } }),
        ),
        "/stats": byAccount(statsOf(3), statsOf(5)),
        "/streak": byAccount(
          { date: TODAY, streak: 5, todayCounts: true },
          { date: TODAY, streak: 0, todayCounts: false },
        ),
        "/onboarding/state": byAccount({ show: true }, { show: true }),
        "/onboarding/seen": answers({ seen: true }),
        ...routes,
      },
      before: () => void SecureStore.setItemAsync(KEY, OLD),
    });

  it("T-MOB-S1431 shows the day, the streak, the Termo count and the invitation of the new account, made once", async () => {
    const { api } = await openHoje();
    expect(screen.getByLabelText("sequência de 5 dias")).toBeOnTheScreen();
    expect(screen.getByText("3/6")).toBeOnTheScreen();
    await fireEvent.press(
      screen.getByRole("button", { name: onboarding.dismiss }),
    );
    expect(screen.queryByTestId("onboarding")).toBeNull();

    await act(async () => {
      await deleteHere();
      await jest.advanceTimersByTimeAsync(0);
    });
    await wait();

    expect(screen.getByLabelText("sequência de 0 dias")).toBeOnTheScreen();
    expect(screen.queryByText("3/6")).toBeNull();
    expect(screen.getByText("5/6")).toBeOnTheScreen();
    expect(screen.getByTestId("onboarding")).toBeOnTheScreen();
    expect(api.to("/session/native")).toHaveLength(1);
  });

  it("T-MOB-S1432 waits, with no day and no number, until the new account answers", async () => {
    const day = held();
    const streak = held();
    const { api } = await openHoje();
    api.routes["/day"] = day.route;
    api.routes["/streak"] = streak.route;

    await act(() => deleteHere());
    expect(screen.getByText(copy.daily.loadingDay)).toBeOnTheScreen();
    expect(screen.queryByLabelText(/^sequência de/)).toBeNull();

    day.resolve(reply(200, aDay(TODAY)));
    await wait();
    expect(screen.getByRole("link", { name: "Jogar Termo" })).toBeOnTheScreen();
  });

  it("T-MOB-S1437 has no day to show when the new account cannot be reached", async () => {
    const { api } = await openHoje();
    api.routes["/day"] = noAnswer;
    await act(() => deleteHere());
    await wait();
    expect(
      screen.getByRole("button", { name: "Tentar de novo" }),
    ).toBeOnTheScreen();
    expect(screen.queryByText("Jogar")).toBeNull();
  });

  it("T-MOB-S1433 a day read that was out for the old account neither shows nor counts as a failure", async () => {
    const { api, app } = await openHoje();
    const late = held();
    const fresh = held();
    api.routes["/day"] = (sent) =>
      bearerOf(sent) === OLD ? late.route() : fresh.route();
    await act(() => {
      app.refreshServerDay();
    });
    const known = await renderHook(() => app.useKnownDay());

    await act(() => deleteHere());
    late.resolve(reply(200, aDay(TODAY)));
    await wait();
    expect(known.result.current).toEqual({ state: "waiting", day: undefined });

    fresh.resolve(reply(200, aDay(TODAY)));
    await wait();
    expect(known.result.current).toEqual({ state: "live", day: aDay(TODAY) });
  });
});
