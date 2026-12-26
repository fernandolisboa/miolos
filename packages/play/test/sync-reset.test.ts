import { afterEach, beforeEach, expect, it, vi } from "vitest";

import type { HttpResponse } from "../src/platform";
import { solvedBinairoRecord } from "./binairo-day";
import { memoryStore } from "./memory-store";

const API_URL = "https://api.example.test";
const [first, second, later] = ["2026-12-21", "2026-12-20", "2026-12-22"].map(
  (date) => ({ ...solvedBinairoRecord(), date }),
) as [Record, Record, Record];
type Record = ReturnType<typeof solvedBinairoRecord>;

const response = (status: number, body: unknown = {}): HttpResponse => ({
  ok: status === 200,
  status,
  json: () => Promise.resolve(body),
});

const recorded = (record: Record) => ({
  game: record.game,
  date: record.date,
  outcome: "won",
  onTime: true,
  recorded: true,
  elapsedMs: record.elapsedMs,
  hintsUsed: record.hintsUsed,
});

const session = {
  userId: "0f8fad5b-d9cb-469f-a165-70867728950e",
  created: true,
};

const turn = (ms = 0) => vi.advanceTimersByTimeAsync(ms);

async function load() {
  vi.resetModules();
  const sent: string[] = [];
  const waiting: ((value: HttpResponse) => void)[] = [];
  const device = memoryStore();
  const { installPlatform, platform } = await import("../src/platform");
  installPlatform({
    ...platform(),
    storage: { open: () => device.store, onExternalChange: () => () => {} },
    http: {
      baseUrl: () => API_URL,
      send: (url, request) => {
        const { date } = JSON.parse(request?.body ?? "{}") as { date?: string };
        sent.push(date ?? url.replace(API_URL, ""));
        return new Promise((resolve) => {
          waiting.push(resolve);
        });
      },
    },
  });
  const sync = await import("../src/play/sync");
  const { writePlayRecord } = await import("../src/play/play-record");
  const settled = vi.fn();
  sync.onRecordSettled(settled);
  return {
    ...sync,
    writePlayRecord,
    sent,
    settled,
    stored: device.entries,
    answer: async (value: HttpResponse) => {
      waiting.shift()!(value);
      await turn();
    },
  };
}

let sync: Awaited<ReturnType<typeof load>>;

beforeEach(async () => {
  vi.useFakeTimers();
  vi.spyOn(console, "error").mockImplementation(() => {});
  sync = await load();
  startBoth();
});

afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

function startBoth() {
  sync.writePlayRecord(second);
  void sync.flushPendingCompletions(first);
}

function reset() {
  sync.stored.clear();
  sync.resetCompletionSync();
}

async function firstOnItsWay() {
  await turn();
  await sync.answer(response(200, session));
  expect(sync.sent).toEqual(["/session", first.date]);
}

it.each([
  ["recorded", response(200, recorded(first))],
  ["refused for good", response(422)],
  ["a server fault", response(503)],
])(
  "T-PLAY-S1483: after a reset, a late answer (%s) settles nothing and the second game is never sent",
  async (_name, late) => {
    await firstOnItsWay();
    reset();
    await sync.answer(late);
    await turn(120_000);
    await sync.flushPendingCompletions();

    expect(sync.sent).toEqual(["/session", first.date]);
    expect(sync.settled).not.toHaveBeenCalled();
    expect(sync.stored.size).toBe(0);
  },
);

it("T-PLAY-S1484: a reset during the first session request sends no game at all", async () => {
  await turn();
  reset();
  await sync.answer(response(200, session));
  await turn(120_000);
  expect(sync.sent).toEqual(["/session"]);
});

it("T-PLAY-S1485: after a reset, a refused session is not renewed, and a renewed one sends nothing", async () => {
  await firstOnItsWay();
  reset();
  await sync.answer(response(401));
  expect(sync.sent).toEqual(["/session", first.date]);

  sync = await load();
  startBoth();
  await firstOnItsWay();
  await sync.answer(response(401));
  expect(sync.sent).toEqual(["/session", first.date, "/session"]);
  reset();
  await sync.answer(response(200, session));
  await turn(120_000);
  expect(sync.sent).toEqual(["/session", first.date, "/session"]);
});

it("T-PLAY-S1486: a reset while the answer is being read writes nothing back", async () => {
  await firstOnItsWay();
  let read: (body: unknown) => void = () => {};
  await sync.answer({
    ...response(200),
    json: () =>
      new Promise((resolve) => {
        read = resolve;
      }),
  });
  reset();
  read(recorded(first));
  await turn(120_000);

  expect(sync.settled).not.toHaveBeenCalled();
  expect(sync.stored.size).toBe(0);
  expect(sync.sent).toEqual(["/session", first.date]);
});

it("T-PLAY-S1487: a game finished after the reset is sent, though the old answer is still out", async () => {
  await firstOnItsWay();
  reset();
  void sync.flushPendingCompletions(later);
  await turn(60_000);
  await sync.answer(response(503));
  await turn(15_000);

  expect(sync.sent).toEqual(["/session", first.date, later.date]);
  await sync.answer(response(200, recorded(later)));
  expect(sync.settled).toHaveBeenCalledTimes(1);
});

it("T-PLAY-S1488: a reset cancels the retry that was waiting", async () => {
  await firstOnItsWay();
  await sync.answer(response(503));
  await sync.answer(response(503));
  expect(vi.getTimerCount()).toBe(1);

  reset();
  expect(vi.getTimerCount()).toBe(0);
});
