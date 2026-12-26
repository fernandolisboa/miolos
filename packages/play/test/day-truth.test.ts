import { GAMES, recordFor, type DayResponse } from "@miolos/core";
import { beforeEach, expect, it, vi } from "vitest";

import type { HttpResponse } from "../src/platform";

const dayOf = (date: string): DayResponse => ({
  date,
  games: recordFor(GAMES, () => ({ status: "pending" as const })),
});

let answers: ((body: unknown, status?: number) => void)[];

async function load() {
  vi.resetModules();
  answers = [];
  const { installPlatform, platform } = await import("../src/platform");
  installPlatform({
    ...platform(),
    http: {
      baseUrl: () => "https://api.example.test",
      send: (url) =>
        url.endsWith("/day")
          ? new Promise<HttpResponse>((resolve) => {
              answers.push((body, status = 200) => {
                resolve({
                  ok: status === 200,
                  status,
                  json: () => Promise.resolve(body),
                });
              });
            })
          : Promise.reject(new Error("offline")),
    },
  });
  const store = await import("../src/day/day-truth");
  const read = vi.fn<(day: DayResponse | undefined) => void>();
  store.onDayRead(read);
  return { ...store, read };
}

const settle = () =>
  new Promise<void>((resolve) => {
    setTimeout(resolve, 0);
  });

let store: Awaited<ReturnType<typeof load>>;

beforeEach(async () => {
  store = await load();
});

it("T-PLAY-S1327: a reread asked for during a read runs after it, once; a plain refresh joins it", async () => {
  store.refreshDayTruth();
  store.refreshDayTruth();
  store.rereadDayTruth();
  store.rereadDayTruth();
  expect(answers).toHaveLength(1);

  answers[0]!(dayOf("2026-12-25"));
  await settle();
  expect(answers).toHaveLength(2);
  answers[1]!(dayOf("2026-12-25"));
  await settle();
  expect(answers).toHaveLength(2);

  store.rereadDayTruth();
  expect(answers).toHaveLength(3);
});

it("T-PLAY-S1328: every read reports its answer, and an unchanged day is the same object", async () => {
  store.seedDayTruth(dayOf("2026-12-24"));
  store.refreshDayTruth();
  answers[0]!(dayOf("2026-12-25"));
  await settle();
  store.refreshDayTruth();
  answers[1]!(dayOf("2026-12-25"));
  await settle();
  store.refreshDayTruth();
  answers[2]!({}, 500);
  await settle();

  const [[first], [second], [third]] = store.read.mock.calls as [
    [unknown],
    [unknown],
    [unknown],
  ];
  expect(first).toEqual(dayOf("2026-12-25"));
  expect(second).toBe(first);
  expect(third).toBeUndefined();
});

it("T-PLAY-S1329: a seed never replaces what the server said", async () => {
  store.refreshDayTruth();
  answers[0]!(dayOf("2026-12-25"));
  await settle();
  store.seedDayTruth(dayOf("2026-12-24"));
  store.refreshDayTruth();
  answers[1]!(dayOf("2026-12-25"));
  await settle();

  expect(store.read.mock.calls[1]![0]).toBe(store.read.mock.calls[0]![0]);
});

it("T-PLAY-S1489: a reset drops the read that was out and lets the next one start at once", async () => {
  store.refreshDayTruth();
  store.rereadDayTruth();
  store.resetDayTruth();
  store.refreshDayTruth();
  expect(answers).toHaveLength(2);

  answers[0]!(dayOf("2026-12-24"));
  await settle();
  expect(store.read).not.toHaveBeenCalled();
  store.refreshDayTruth();
  expect(answers).toHaveLength(2);

  answers[1]!(dayOf("2026-12-25"));
  await settle();
  expect(store.read.mock.calls).toEqual([[dayOf("2026-12-25")]]);
  expect(answers).toHaveLength(2);
});

it("T-PLAY-S1490: a reset forgets the day, so another can be seeded", async () => {
  store.seedDayTruth(dayOf("2026-12-24"));
  store.resetDayTruth();
  const seeded = dayOf("2026-12-24");
  store.seedDayTruth(seeded);
  store.refreshDayTruth();
  answers[0]!(dayOf("2026-12-24"));
  await settle();
  expect(store.read.mock.calls[0]![0]).toBe(seeded);
});
