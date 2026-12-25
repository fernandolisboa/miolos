import { changeAppState } from "./app-state";
import {
  API_URL,
  fakeApi,
  held,
  never,
  noAnswer,
  reply,
  type Route,
} from "./api";
import { finishedGame } from "./finished-game";
import { install } from "./launch";

const ok = () => reply(200, {});
const wait = (ms: number) => jest.advanceTimersByTimeAsync(ms);

beforeEach(() => {
  jest.useFakeTimers();
});

afterEach(() => {
  jest.restoreAllMocks();
});

async function open(routes: Record<string, Route>) {
  const api = fakeApi(routes);
  const app = await install();
  const online = jest.fn();
  app.lifecycle.listen("online", online);
  const ask = (path: string) => {
    const answer = app.http.send(`${API_URL}${path}`);
    answer.catch(() => {});
    return answer;
  };
  const probes = () => api.to("/app/status").length;
  return { api, app, online, ask, probes };
}

it("T-MOB-S1155 asks after 5, 10, 20, 40 and then every 60 s, and says once that it is back", async () => {
  const { api, app, online, ask, probes } = await open({
    "/hints": noAnswer,
    "/app/status": noAnswer,
  });
  await expect(ask("/hints")).rejects.toThrow("offline");
  expect(app.lifecycle.isOnline()).toBe(false);

  let asked = 0;
  for (const seconds of [5, 10, 20, 40, 60, 60]) {
    await wait(seconds * 1_000 - 1);
    expect(probes()).toBe(asked);
    await wait(1);
    asked += 1;
    expect(probes()).toBe(asked);
  }

  api.routes["/app/status"] = () => reply(500, {});
  await wait(60_000);
  expect(app.lifecycle.isOnline()).toBe(true);
  expect(online).not.toHaveBeenCalled();

  api.routes["/app/status"] = ok;
  await wait(60_000);
  expect(online).toHaveBeenCalledTimes(1);

  await wait(600_000);
  expect(probes()).toBe(asked + 2);
  expect(online).toHaveBeenCalledTimes(1);
});

it("T-MOB-S1155a is back as soon as any request succeeds", async () => {
  const { api, app, online, ask, probes } = await open({ "/hints": noAnswer });
  await expect(ask("/hints")).rejects.toThrow("offline");

  api.routes["/hints"] = ok;
  await ask("/hints");

  expect(app.lifecycle.isOnline()).toBe(true);
  expect(online).toHaveBeenCalledTimes(1);
  await wait(60_000);
  expect(probes()).toBe(0);
});

it("T-MOB-S1156 stops asking in the background, and asks at once on return", async () => {
  const { ask, online, probes } = await open({
    "/hints": noAnswer,
    "/app/status": noAnswer,
  });
  await expect(ask("/hints")).rejects.toThrow("offline");

  changeAppState("background");
  await expect(ask("/hints")).rejects.toThrow("offline");
  await wait(600_000);
  expect(probes()).toBe(0);

  changeAppState("active");
  await wait(0);
  expect(probes()).toBe(1);
  expect(online).not.toHaveBeenCalled();
});

it("T-MOB-S1157 counts a 500 as an answer: still online, and nothing to ask", async () => {
  const { app, ask, probes } = await open({ "/hints": () => reply(500, {}) });

  expect((await ask("/hints")).status).toBe(500);

  expect(app.lifecycle.isOnline()).toBe(true);
  await wait(600_000);
  expect(probes()).toBe(0);
});

it.each<[string, Route]>([
  ["no headers", never],
  [
    "a body that never ends",
    () =>
      Promise.resolve({
        ok: true,
        status: 200,
        text: () => new Promise<string>(() => {}),
      } as Response),
  ],
])(
  "T-MOB-S1158 gives up after 15 s on %s, and cancels it",
  async (_name, route) => {
    const { app, ask } = await open({ "/hints": route });
    const failed = jest.fn();
    void ask("/hints").catch(failed);
    const signal = jest.mocked(fetch).mock.calls[0]![1]!.signal!;

    await wait(14_999);
    expect(failed).not.toHaveBeenCalled();
    expect(signal.aborted).toBe(false);
    await wait(1);

    expect(failed).toHaveBeenCalledTimes(1);
    expect(signal.aborted).toBe(true);
    expect(app.lifecycle.isOnline()).toBe(false);
  },
);

it("T-MOB-S1192 leaves an answered request alone after 15 s", async () => {
  const { app, ask } = await open({ "/hints": ok });
  await ask("/hints");
  const signal = jest.mocked(fetch).mock.calls[0]![1]!.signal!;

  await wait(20_000);

  expect(signal.aborted).toBe(false);
  expect(app.lifecycle.isOnline()).toBe(true);
});

it.each([
  ["fails at once", noAnswer],
  ["hangs", never],
])(
  "T-MOB-S1193 stays bounded while /completions %s and every other route answers",
  async (_name, completions) => {
    const { api, app, ask, probes } = await open({
      "/completions": completions,
      "/day": ok,
    });
    app.lifecycle.listen("online", () => void ask("/day"));
    app.writePlayRecord(finishedGame);

    app.startCompletionSync();
    await wait(600_000);

    expect(probes()).toBeGreaterThan(8);
    expect(probes()).toBeLessThan(15);
    expect(api.to("/completions").length).toBeLessThan(20);
    expect(app.listPendingRecords()).toHaveLength(1);
  },
);

it("T-MOB-S1193a starts again at 5 s once the network was calm", async () => {
  const { api, ask, probes } = await open({ "/hints": noAnswer });
  for (const delay of [5_000, 10_000, 20_000]) {
    ask("/hints").catch(() => {});
    await wait(delay);
  }
  expect(probes()).toBe(3);

  api.routes["/hints"] = ok;
  await wait(120_001);
  await ask("/hints");
  api.routes["/hints"] = noAnswer;
  await expect(ask("/hints")).rejects.toThrow("offline");
  await wait(5_000);

  expect(probes()).toBe(4);
});

it("T-MOB-S1155b asks once at a time", async () => {
  const slow = held();
  const { api, ask, probes } = await open({
    "/hints": noAnswer,
    "/app/status": slow.route,
  });
  await expect(ask("/hints")).rejects.toThrow("offline");
  await wait(5_000);
  changeAppState("background");
  changeAppState("active");
  await wait(0);
  expect(probes()).toBe(1);

  api.routes["/app/status"] = ok;
  slow.resolve(noAnswer());
  await wait(10_000);
  expect(probes()).toBe(2);
});
