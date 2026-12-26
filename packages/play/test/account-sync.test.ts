import { afterEach, beforeEach, expect, it, vi } from "vitest";

import type { HttpResponse } from "../src/platform";
import { memoryStore } from "./memory-store";

const API_URL = "https://api.example.test";
const FLAG = "miolos-settings-sync";
const READ = "/account/game-settings/state";
const WRITE = "/account/game-settings";

type Route = (body: unknown) => Promise<HttpResponse>;

const reply = (body: unknown, status = 200): Promise<HttpResponse> =>
  Promise.resolve({
    ok: status === 200,
    status,
    json: () => Promise.resolve(body),
  });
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
  };
  const { installPlatform, platform } = await import("../src/platform");
  installPlatform({
    ...platform(),
    storage: { open: () => store, onExternalChange: () => () => {} },
    http: {
      baseUrl: () => API_URL,
      send: (url, request) => {
        const path = url.replace(API_URL, "");
        if (path === "/session") {
          return reply({
            userId: "0f8fad5b-d9cb-469f-a165-70867728950e",
            created: false,
          });
        }
        sent.push(path);
        return routes[path]!(JSON.parse(request?.body ?? "null"));
      },
    },
  });
  const settings = await import("../src/settings/settings");
  const sync = await import("../src/settings/account-sync");
  const goOffline = () => {
    routes[READ] = offline;
    routes[WRITE] = offline;
  };
  const goOnline = () => {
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

it("T-PLAY-S1492a: a change made while that first read is out does not go over the account's copy either", async () => {
  const app = await load();
  let fail: () => void = () => {};
  app.routes[READ] = () =>
    new Promise((_resolve, reject) => {
      fail = () => {
        reject(new TypeError("offline"));
      };
    });
  const first = app.turnSyncOn();
  await turn();
  app.change({ endAnimation: false });
  fail();
  await first;
  await turn(800);

  app.goOnline();
  await app.resyncSettings();
  expect(app.pushed).toEqual([]);
  expect(app.readSettings()).toMatchObject({
    showClock: false,
    endAnimation: true,
  });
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
