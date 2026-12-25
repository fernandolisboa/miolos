import { act, renderHook } from "@testing-library/react-native";
import Storage from "expo-sqlite/kv-store";

import { aDay, NOON_TODAY, TODAY, YESTERDAY } from "./a-day";
import { fakeApi, held, noAnswer, reply, type Route } from "./api";
import { changeAppState } from "./app-state";
import { finishedGame, recorded } from "./finished-game";
import { install, launch } from "./launch";

const wait = (ms = 0) => act(() => jest.advanceTimersByTimeAsync(ms));
const day = (date: string) => () => reply(200, aDay(date));
const streakOf = (streak: number) => () =>
  reply(200, { date: TODAY, streak, todayCounts: streak > 0 });
const serverFault: Route = () => reply(500, {});

beforeEach(() => {
  jest.useFakeTimers({ now: NOON_TODAY });
});

afterEach(() => {
  jest.restoreAllMocks();
});

async function reopenWith(stored: unknown, routes: Record<string, Route>) {
  const api = fakeApi(routes);
  await install();
  Storage.setItemSync(
    "miolos:day",
    typeof stored === "string" ? stored : JSON.stringify(stored),
  );
  return { api, app: launch() };
}

async function show(app: ReturnType<typeof launch>) {
  const seen: unknown[] = [];
  const view = await renderHook(() => {
    const known = app.useKnownDay();
    if (known !== seen.at(-1)) {
      seen.push(known);
    }
    return known;
  });
  return { seen, view, now: () => view.result.current };
}

describe("the day the app is on", () => {
  it("T-MOB-S1160 paints the stored day at once, then says it is offline, then goes live", async () => {
    const stored = aDay(TODAY, { sudoku: { status: "completed" } });
    const { api, app } = await reopenWith(stored, { "/day": noAnswer });

    const { seen, now } = await show(app);
    expect(seen[0]).toEqual({ state: "waiting", day: stored });
    await wait();
    expect(now()).toEqual({ state: "stored", day: stored, because: "offline" });

    api.routes["/day"] = () => reply(200, stored);
    await wait(5_000);
    expect(now()).toEqual({ state: "live", day: stored });

    api.routes["/day"] = noAnswer;
    await wait(60_000);
    expect(now()).toEqual({ state: "stored", day: stored, because: "offline" });
  });

  it("T-MOB-S1161 after midnight with no network, waits and then keeps the stored date", async () => {
    const { app } = await reopenWith(aDay(YESTERDAY), { "/day": noAnswer });

    const { seen, now } = await show(app);
    expect(seen[0]).toEqual({ state: "waiting", day: undefined });
    await wait();

    expect(now()).toEqual({
      state: "stored",
      day: aDay(YESTERDAY),
      because: "offline",
    });
  });

  it("T-MOB-S1162 on a new day, never shows yesterday before the server answers", async () => {
    const { app } = await reopenWith(aDay(YESTERDAY), { "/day": day(TODAY) });

    const { seen } = await show(app);
    await wait();

    expect(seen).toEqual([
      { state: "waiting", day: undefined },
      { state: "live", day: aDay(TODAY) },
    ]);
    expect(Storage.getItemSync("miolos:day")).toBe(JSON.stringify(aDay(TODAY)));
  });

  it("T-MOB-S1162a lets a wrong clock cost a wait and nothing else", async () => {
    jest.setSystemTime(new Date("2031-05-01T15:00:00Z"));
    const { app } = await reopenWith(aDay(TODAY), { "/day": day(TODAY) });

    const { seen } = await show(app);
    await wait();

    expect(seen).toEqual([
      { state: "waiting", day: undefined },
      { state: "live", day: aDay(TODAY) },
    ]);
  });

  it("T-MOB-S1162b reads the clock in São Paulo", async () => {
    jest.setSystemTime(new Date("2026-12-26T02:59:00Z"));
    const { app } = await reopenWith(aDay(TODAY), { "/day": noAnswer });
    expect((await show(app)).seen[0]).toEqual({
      state: "waiting",
      day: aDay(TODAY),
    });
  });

  it("T-MOB-S1163 has no day on a first launch with no network, until a retry works", async () => {
    const api = fakeApi({ "/day": noAnswer });
    const app = await install();

    const { seen, now } = await show(app);
    expect(seen[0]).toEqual({ state: "waiting", day: undefined });
    await wait();
    expect(now()).toEqual({ state: "none", because: "offline" });

    const slow = held();
    api.routes["/day"] = slow.route;
    await act(() => {
      app.retryKnownDay();
    });
    expect(now()).toEqual({ state: "waiting", day: undefined });
    slow.resolve(reply(200, aDay(TODAY)));
    await wait();
    expect(now()).toEqual({ state: "live", day: aDay(TODAY) });
  });

  it("T-MOB-S1195 blames the server, not the connection, for a 500", async () => {
    const { app } = await reopenWith(aDay(TODAY), { "/day": serverFault });
    const stored = await show(app);
    await wait();
    expect(stored.now()).toEqual({
      state: "stored",
      day: aDay(TODAY),
      because: "server",
    });
    await stored.view.unmount();

    const first = await show(await install());
    await wait();
    expect(first.now()).toEqual({ state: "none", because: "server" });
  });

  it.each(["{", "null", JSON.stringify({ date: TODAY })])(
    "T-MOB-S1160a counts a stored %s as no day",
    async (stored) => {
      const { app } = await reopenWith(stored, { "/day": noAnswer });
      const { now } = await show(app);
      await wait();
      expect(now()).toEqual({ state: "none", because: "offline" });
    },
  );

  it("T-MOB-S1196 offline, still knows what another device finished", async () => {
    const stored = aDay(TODAY, {
      sudoku: { status: "completed", elapsedMs: 90_000 },
    });
    const { app } = await reopenWith(stored, { "/day": noAnswer });

    const view = await renderHook(() => ({
      state: app.useDayState(TODAY),
      done: app.useServerDoneGames(TODAY),
      claim: app.useServerDayClaim(TODAY, "sudoku"),
      other: app.useServerDoneGames(YESTERDAY),
    }));
    await wait();

    expect(view.result.current.state.sudoku).toEqual({
      status: "completed",
      elapsedMs: 90_000,
    });
    expect(view.result.current.done).toEqual(["sudoku"]);
    expect(view.result.current.claim).toEqual(stored.games.sudoku);
    expect(view.result.current.other).toBeUndefined();
  });
});

describe("after a finished game reaches the server", () => {
  it("T-MOB-S1197 at a cold start, yesterday's game fixes the streak though the day stays the same", async () => {
    let streak = 0;
    const post = held();
    const { api, app } = await reopenWith(aDay(TODAY), {
      "/day": day(TODAY),
      "/streak": () => streakOf(streak)(),
      "/completions": post.route,
    });
    app.writePlayRecord(finishedGame);

    const known = await show(app);
    const shown = await renderHook(() => app.useStreak());
    const stop = app.startCompletionSync();
    await wait();
    expect(shown.result.current?.streak).toBe(0);
    expect(api.to("/day")).toHaveLength(1);

    streak = 7;
    post.resolve(recorded());
    await wait();

    expect(api.to("/day")).toHaveLength(2);
    expect(shown.result.current?.streak).toBe(7);
    expect(known.now()).toEqual({ state: "live", day: aDay(TODAY) });
    stop();
  });

  it("T-MOB-S1198 reads the day again after a read that left before the game landed", async () => {
    const early = held();
    const { api, app } = await reopenWith(aDay(TODAY), {
      "/day": early.route,
      "/streak": streakOf(1),
      "/completions": recorded,
    });
    const known = await show(app);
    await wait();
    expect(api.to("/day")).toHaveLength(1);

    await act(() => app.flushPendingCompletions(finishedGame));
    expect(api.to("/completions")).toHaveLength(1);
    expect(api.to("/day")).toHaveLength(1);

    const landed = aDay(TODAY, { binairo: { status: "completed" } });
    api.routes["/day"] = () => reply(200, landed);
    early.resolve(reply(200, aDay(TODAY)));
    await wait();

    expect(api.to("/day")).toHaveLength(2);
    expect(known.now()).toEqual({ state: "live", day: landed });
  });
});

describe("the streak", () => {
  it("T-MOB-S1194 has no number until the server gives one, and none from before a finished game", async () => {
    const { api, app } = await reopenWith(aDay(TODAY), {
      "/day": noAnswer,
      "/streak": streakOf(3),
    });
    const seen: (number | undefined)[] = [];
    await renderHook(() => {
      app.useKnownDay();
      const streak = app.useStreak()?.streak;
      if (streak !== seen.at(-1) || seen.length === 0) {
        seen.push(streak);
      }
    });
    await wait();
    expect(seen).toEqual([undefined]);

    api.routes["/day"] = day(TODAY);
    await wait(5_000);
    expect(seen).toEqual([undefined, 3]);

    const late = held();
    api.routes["/completions"] = recorded;
    api.routes["/streak"] = late.route;
    await act(() => app.flushPendingCompletions(finishedGame));
    await wait();
    expect(seen).toEqual([undefined, 3, undefined]);

    late.resolve(streakOf(4)());
    await wait();
    expect(seen).toEqual([undefined, 3, undefined, 4]);
  });

  it("T-MOB-S1194a is read when the day changes, not on every read", async () => {
    const { api, app } = await reopenWith(aDay(YESTERDAY), {
      "/day": day(YESTERDAY),
      "/streak": streakOf(3),
    });
    const { view } = await show(app);
    await wait(180_000);
    expect(api.to("/day").length).toBeGreaterThan(3);
    expect(api.to("/streak")).toHaveLength(1);

    api.routes["/day"] = day(TODAY);
    await wait(60_000);
    expect(api.to("/streak")).toHaveLength(2);
    await view.unmount();
  });

  it("T-MOB-S1194b drops an answer that left before the game was recorded, and asks until one comes", async () => {
    const old = held();
    const { api, app } = await reopenWith(aDay(TODAY), {
      "/day": day(TODAY),
      "/streak": old.route,
      "/completions": recorded,
    });
    await show(app);
    const shown = await renderHook(() => app.useStreak());
    await wait();
    expect(api.to("/streak")).toHaveLength(1);

    api.routes["/streak"] = serverFault;
    await act(() => app.flushPendingCompletions(finishedGame));
    old.resolve(streakOf(0)());
    await wait();
    expect(shown.result.current).toBeUndefined();

    api.routes["/streak"] = streakOf(1);
    changeAppState("background");
    changeAppState("active");
    await wait();
    expect(shown.result.current?.streak).toBe(1);
  });
});
