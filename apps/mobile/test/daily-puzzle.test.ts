import type { DailyBinairoResponse } from "@miolos/core";
import Storage from "expo-sqlite/kv-store";

import { aDay, NOON_TODAY, TODAY, YESTERDAY } from "./a-day";
import { fakeApi, noAnswer, reply } from "./api";
import { install, launch } from "./launch";

const SLOT = "miolos:daily:binairo";

const binairo = (date: string): DailyBinairoResponse => ({
  game: "binairo",
  date,
  size: 8,
  givens: Array.from({ length: 64 }, () => null),
});

const serve = (body: unknown, status = 200) =>
  fakeApi({
    "/daily/binairo": () => reply(status, body),
    "/day": () => reply(200, aDay(TODAY)),
  });

beforeEach(() => {
  jest.useFakeTimers({ now: NOON_TODAY });
});

afterEach(() => {
  jest.restoreAllMocks();
});

describe("the stored puzzle", () => {
  it("T-MOB-S1164 is used after a restart, on its own day and for its own game", async () => {
    serve(binairo(TODAY));
    const first = await install();
    expect(first.readDailyPuzzle("binairo", TODAY)).toBeUndefined();

    expect(await first.fetchDailyPuzzle("binairo", TODAY)).toEqual({
      kind: "puzzle",
      puzzle: binairo(TODAY),
    });

    const app = launch();
    expect(app.readDailyPuzzle("binairo", TODAY)).toEqual(binairo(TODAY));
    expect(app.readDailyPuzzle("binairo", YESTERDAY)).toBeUndefined();
    expect(app.readDailyPuzzle("binairo", "2026-12-26")).toBeUndefined();
    expect(app.readDailyPuzzle("sudoku", TODAY)).toBeUndefined();
  });

  it.each([
    ["broken JSON", "{"],
    ["another shape", JSON.stringify({ ...binairo(TODAY), size: 9 })],
    [
      "another game",
      JSON.stringify({ game: "termo", date: TODAY, length: 5, attempts: 6 }),
    ],
  ])("T-MOB-S1165 counts as absent with %s", async (_name, stored) => {
    const app = await install();
    Storage.setItemSync(SLOT, stored);

    expect(app.readDailyPuzzle("binairo", TODAY)).toBeUndefined();
  });

  it("T-MOB-S1166 gives its slot to the next day's", async () => {
    serve(binairo(YESTERDAY));
    const app = await install();
    await app.fetchDailyPuzzle("binairo", YESTERDAY);
    serve(binairo(TODAY));
    await app.fetchDailyPuzzle("binairo", TODAY);

    expect(app.readDailyPuzzle("binairo", YESTERDAY)).toBeUndefined();
    expect(app.readDailyPuzzle("binairo", TODAY)).toEqual(binairo(TODAY));
    expect(Storage.getLengthSync()).toBe(1);
  });
});

describe("the puzzle from the server", () => {
  it("T-MOB-S1199 newer than the known day is accepted, and the day is read again", async () => {
    const api = serve(binairo(TODAY));
    const app = await install();

    const answer = await app.fetchDailyPuzzle("binairo", YESTERDAY);
    await jest.advanceTimersByTimeAsync(0);

    expect(answer).toEqual({ kind: "puzzle", puzzle: binairo(TODAY) });
    expect(api.to("/day")).toHaveLength(1);
    await app.fetchDailyPuzzle("binairo", TODAY);
    await jest.advanceTimersByTimeAsync(0);
    expect(api.to("/day")).toHaveLength(1);
  });

  it.each([
    ["404", {}, 404, { kind: "missing" }],
    ["500", {}, 500, { kind: "failed", because: "server" }],
    ["another shape", {}, 200, { kind: "failed", because: "server" }],
    [
      "an older day",
      binairo(YESTERDAY),
      200,
      { kind: "failed", because: "server" },
    ],
  ])(
    "T-MOB-S1199a is not one with %s, and the slot stays",
    async (_name, body, status, expected) => {
      serve(binairo(TODAY));
      const app = await install();
      await app.fetchDailyPuzzle("binairo", TODAY);
      serve(body, status);

      expect(await app.fetchDailyPuzzle("binairo", TODAY)).toEqual(expected);
      expect(app.readDailyPuzzle("binairo", TODAY)).toEqual(binairo(TODAY));
    },
  );

  it("T-MOB-S1199b says when there was no network, and carries no token", async () => {
    const api = fakeApi({ "/daily/binairo": noAnswer });
    const app = await install();

    expect(await app.fetchDailyPuzzle("binairo", TODAY)).toEqual({
      kind: "failed",
      because: "offline",
    });
    expect(api.sent).toHaveLength(1);
  });
});
