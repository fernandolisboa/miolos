import { afterEach, beforeEach, expect, it, vi } from "vitest";

import type { HttpResponse } from "../src/platform";
import { memoryStore } from "./memory-store";

const API_URL = "https://api.example.test";
const FLAG = "miolos-settings-sync";
const READ = "/account/game-settings/state";
const WRITE = "/account/game-settings";
const SESSION = "/session";

type Route = (body: unknown) => Promise<HttpResponse>;

const reply = (body: unknown, status = 200): Promise<HttpResponse> =>
  Promise.resolve({
    ok: status === 200,
    status,
    json: () => Promise.resolve(body),
  });
const opens: Route = () =>
  reply({ userId: "0f8fad5b-d9cb-469f-a165-70867728950e", created: false });
const offline: Route = () => Promise.reject(new TypeError("offline"));
const turn = (ms = 0) => vi.advanceTimersByTimeAsync(ms);

async function load(flag?: { on: boolean; pending: boolean }) {
  vi.resetModules();
  const { entries, store } = memoryStore();
  if (flag !== undefined) {
    entries.set(FLAG, JSON.stringify(flag));
  }
  const sent: string[] = [];
  const pushed: unknown[] = [];
  let account: unknown = { showClock: false };
  const saves: Route = (body) => {
    account = (body as { settings: unknown }).settings;
    pushed.push(account);
    return reply({ saved: true });
  };
  const routes: Record<string, Route> = {
    [READ]: () => reply({ settings: account }),
    [WRITE]: saves,
    [SESSION]: opens,
  };
  const { installPlatform, platform } = await import("../src/platform");
  installPlatform({
    ...platform(),
    storage: { open: () => store, onExternalChange: () => () => {} },
    http: {
      baseUrl: () => API_URL,
      send: (url, request) => {
        const path = url.replace(API_URL, "");
        if (path === SESSION) {
          return routes[SESSION]!(undefined);
        }
        sent.push(path);
        return routes[path]!(JSON.parse(request?.body ?? "null"));
      },
    },
  });
  const settings = await import("../src/settings/settings");
  const sync = await import("../src/settings/account-sync");
  const goOffline = () => {
    routes[SESSION] = offline;
    routes[READ] = offline;
    routes[WRITE] = offline;
  };
  const goOnline = () => {
    routes[SESSION] = opens;
    routes[READ] = () => reply({ settings: account });
    routes[WRITE] = saves;
  };
  return {
    ...settings,
    ...sync,
    change: (next: Partial<ReturnType<typeof settings.readSettings>>) => {
      settings.writeSettings({ ...settings.readSettings(), ...next });
    },
    setAccount: (next: unknown) => {
      account = next;
    },
    flag: () => JSON.parse(entries.get(FLAG) ?? "null") as unknown,
    sent,
    pushed,
    routes,
    goOffline,
    goOnline,
  };
}

beforeEach(() => {
  vi.useFakeTimers();
});

afterEach(() => {
  vi.useRealTimers();
});

it("T-PLAY-S1491: a change made with no network, on a device that already synced, is kept and sent once the network is back", async () => {
  const app = await load({ on: true, pending: false });
  app.goOffline();
  await app.startSettingsSync();

  app.change({ endAnimation: false });
  await turn(800);
  expect(app.flag()).toEqual({ on: true, pending: true });
  expect(app.pushed).toEqual([]);

  app.goOnline();
  await app.resyncSettings();

  expect(app.readSettings()).toMatchObject({
    showClock: true,
    endAnimation: false,
  });
  expect(app.pushed).toEqual([app.readSettings()]);
  expect(app.flag()).toEqual({ on: true, pending: false });
});

it("T-PLAY-S1492: a device that never read the account's copy does not write over it, and takes it once it can", async () => {
  const app = await load();
  app.goOffline();
  await app.turnSyncOn();
  app.change({ endAnimation: false });
  await turn(800);
  expect(app.sent).toEqual([READ]);
  expect(app.flag()).toEqual({ on: true, pending: false });

  await app.resyncSettings();
  app.change({ mistakeLimit: true });
  await turn(800);
  expect(app.sent).toEqual([READ, READ]);

  app.goOnline();
  await app.resyncSettings();
  expect(app.readSettings()).toMatchObject({
    showClock: false,
    endAnimation: true,
    mistakeLimit: false,
  });
  expect(app.pushed).toEqual([]);

  app.goOffline();
  await app.resyncSettings();
  app.change({ endAnimation: false });
  expect(app.flag()).toEqual({ on: true, pending: true });
});

it.each([
  ["the read fails at once", READ, 0],
  ["the read fails while the push is out", READ, 1_000],
  ["the session fails at once", SESSION, 0],
  ["the session fails while the push is out", SESSION, 1_000],
])(
  "T-PLAY-S1492a: a change made during that first try does not go over the account's copy either, when %s",
  async (_name, path, after) => {
    const app = await load();
    app.goOffline();
    app.routes[WRITE] = () =>
      new Promise((_resolve, reject) => {
        setTimeout(() => {
          reject(new TypeError("offline"));
        }, 500);
      });
    let fail: () => void = () => {};
    app.routes[path] = () =>
      new Promise((_resolve, reject) => {
        fail = () => {
          reject(new TypeError("offline"));
        };
      });
    if (path === READ) {
      app.routes[SESSION] = opens;
    }
    const first = app.turnSyncOn();
    await turn();
    app.change({ endAnimation: false });
    await turn(after);
    fail();
    await turn(2_000);
    await first;
    expect(app.flag()).toEqual({ on: true, pending: false });

    app.goOnline();
    await app.resyncSettings();
    expect(app.pushed).toEqual([]);
    expect(app.readSettings()).toMatchObject({
      showClock: false,
      endAnimation: true,
    });
  },
);

it.each([
  ["push fails before the read answers", READ, offline],
  ["push gets a 500 before the read answers", READ, () => reply(null, 500)],
  ["push fails before the session answers", SESSION, offline],
] as const)(
  "T-PLAY-S1492b: a change made during a first try that ends well is kept and sent, when its %s",
  async (_name, path, write) => {
    const app = await load();
    app.routes[WRITE] = write;
    const answers = app.routes[path]!;
    let answer: () => void = () => {};
    app.routes[path] = () =>
      new Promise((resolve) => {
        answer = () => {
          void answers(undefined).then(resolve);
        };
      });
    const first = app.turnSyncOn();
    await turn();
    app.change({ endAnimation: false });
    await turn(1_000);
    app.goOnline();
    answer();
    await first;

    await app.resyncSettings();
    expect(app.pushed).toEqual([app.readSettings()]);
    expect(app.readSettings().endAnimation).toBe(false);
    expect(app.flag()).toEqual({ on: true, pending: false });
  },
);

it("T-PLAY-S1492c: a refused push is not a first read, so the next change does not go over the account's copy", async () => {
  const app = await load();
  app.routes[SESSION] = () => reply(null, 503);
  app.routes[READ] = () => reply(null, 401);
  app.routes[WRITE] = () => reply(null, 401);
  const first = app.turnSyncOn();
  app.change({ endAnimation: false });
  await first;
  app.goOnline();
  app.change({ mistakeLimit: true });
  await turn(800);
  expect(app.pushed).toEqual([]);

  await app.resyncSettings();
  expect(app.pushed).toEqual([]);
  expect(app.readSettings()).toMatchObject({
    showClock: false,
    endAnimation: true,
  });
});

it("T-PLAY-S1492d: a push that fails after a later read answered leaves nothing to send", async () => {
  const app = await load();
  let failPush: () => void = () => {};
  let failRead: () => void = () => {};
  app.routes[WRITE] = () =>
    new Promise((_resolve, reject) => {
      failPush = () => {
        reject(new TypeError("offline"));
      };
    });
  app.routes[READ] = () =>
    new Promise((_resolve, reject) => {
      failRead = () => {
        reject(new TypeError("offline"));
      };
    });
  const first = app.turnSyncOn();
  await turn();
  app.change({ endAnimation: false });
  await turn(900);
  failRead();
  await first;
  app.goOnline();
  await app.resyncSettings();
  failPush();
  await turn();
  expect(app.flag()).toEqual({ on: true, pending: false });
});

it("T-PLAY-S1492e: the first copy of an account that has none is sent again when its push fails", async () => {
  const app = await load();
  app.setAccount(null);
  app.change({ endAnimation: false });
  app.routes[WRITE] = offline;
  await app.turnSyncOn();
  expect(app.flag()).toEqual({ on: true, pending: true });

  app.goOnline();
  await app.resyncSettings();
  expect(app.pushed).toEqual([app.readSettings()]);
  expect(app.flag()).toEqual({ on: true, pending: false });
});

it("T-PLAY-S1492f: a change undone during the first try leaves nothing to send once the account is taken", async () => {
  const app = await load();
  let answer: () => void = () => {};
  const reads = app.routes[READ]!;
  app.routes[READ] = () =>
    new Promise((resolve) => {
      answer = () => {
        void reads(undefined).then(resolve);
      };
    });
  app.routes[WRITE] = offline;
  const first = app.turnSyncOn();
  await turn();
  app.change({ endAnimation: false });
  app.change({ endAnimation: true });
  await turn(900);
  answer();
  await first;
  expect(app.readSettings().showClock).toBe(false);
  expect(app.flag()).toEqual({ on: true, pending: false });
});

it("T-PLAY-S1493: a resync takes what another device changed, and joins a first read that is still out", async () => {
  const app = await load({ on: true, pending: false });
  let answer: () => void = () => {};
  app.routes[READ] = () =>
    new Promise((resolve) => {
      answer = () => {
        void reply({ settings: { showClock: false } }).then(resolve);
      };
    });
  const first = app.startSettingsSync();
  await turn();
  expect(app.resyncSettings()).toBe(first);
  await turn();
  expect(app.sent).toEqual([READ]);
  answer();
  await first;
  expect(app.readSettings().showClock).toBe(false);

  app.goOnline();
  app.setAccount({ showClock: true, endAnimation: false });
  await app.resyncSettings();
  expect(app.readSettings()).toMatchObject({
    showClock: true,
    endAnimation: false,
  });

  app.change({ showClock: false });
  await turn(800);
  expect(app.sent).toEqual([READ, READ, WRITE]);
});

it("T-PLAY-S1494: a resync sends a change that was waiting, once, instead of reading over it", async () => {
  const app = await load({ on: true, pending: false });
  await app.startSettingsSync();
  app.change({ endAnimation: false });
  await app.resyncSettings();
  await turn(800);

  expect(app.sent).toEqual([READ, WRITE]);
  expect(app.readSettings().endAnimation).toBe(false);
  expect(app.flag()).toEqual({ on: true, pending: false });
});

it("T-PLAY-S1494a: a read that fails after sync was turned off and on again does not stop the new run", async () => {
  const app = await load();
  const reads: { ok: () => void; fail: () => void }[] = [];
  app.routes[READ] = () =>
    new Promise((resolve, reject) => {
      reads.push({
        ok: () => {
          void reply({ settings: { showClock: true } }).then(resolve);
        },
        fail: () => {
          reject(new TypeError("offline"));
        },
      });
    });
  void app.turnSyncOn();
  await turn();
  app.turnSyncOff();
  void app.turnSyncOn();
  await turn();
  app.change({ endAnimation: false });
  reads[0]!.fail();
  await turn();
  reads[1]!.ok();
  await turn(800);

  expect(app.pushed).toEqual([app.readSettings()]);
  expect(app.readSettings().endAnimation).toBe(false);
});
