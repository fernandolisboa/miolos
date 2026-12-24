import { beforeEach, describe, expect, it } from "vitest";

import { gameRows, generalRows } from "../src/settings/game-settings";
import {
  readSettings,
  settingsGames,
  type Settings,
} from "../src/settings/settings";
import { installMemoryStorage, memoryStore } from "./memory-store";

const memory = memoryStore();

const keys = (rows: ReturnType<typeof gameRows>) => rows.map(({ key }) => key);

function row(rows: ReturnType<typeof gameRows>, key: string) {
  const found = rows.find((candidate) => candidate.key === key);
  if (found === undefined) {
    throw new Error(`no row ${key}`);
  }
  return found;
}

function flip(rows: ReturnType<typeof gameRows>, key: string) {
  const found = row(rows, key);
  if (found.kind !== "switch") {
    throw new Error(`${key} is not a switch`);
  }
  found.set(!found.checked);
}

beforeEach(() => {
  installMemoryStorage(memory);
});

describe("the settings rows both platforms draw (T-PLAY-S735)", () => {
  it("lists the general rows: the clock when asked, the limit only for a game that has one", () => {
    const settings = readSettings();

    expect(keys(generalRows(settings, settingsGames(), true))).toEqual([
      "showClock",
      "endAnimation",
      "mistakeLimit",
    ]);
    expect(keys(generalRows(settings, ["binairo"], false))).toEqual([
      "endAnimation",
      "mistakeLimit",
    ]);
    expect(keys(generalRows(settings, ["minesweeper"], false))).toEqual([
      "endAnimation",
    ]);
  });

  it.each(settingsGames())("draws every setting %s has", (game) => {
    const settings = readSettings();

    expect(keys(gameRows(settings, game))).toEqual(
      Object.keys(settings.games[game]),
    );
  });

  it("writes only its own setting, over what is stored now", () => {
    const stale: Settings = readSettings();
    flip(generalRows(stale, ["binairo"], false), "mistakeLimit");
    flip(gameRows(stale, "binairo"), "showErrors");

    expect(readSettings()).toEqual({
      ...stale,
      mistakeLimit: true,
      games: {
        ...stale.games,
        binairo: { ...stale.games.binairo, showErrors: true },
      },
    });
  });

  it("offers a choice with its current value, and writes the one picked", () => {
    const first = row(gameRows(readSettings(), "binairo"), "firstValue");
    const cross = row(gameRows(readSettings(), "nonogram"), "lineCross");
    if (first.kind !== "choice" || cross.kind !== "choice") {
      throw new Error("firstValue and lineCross are choices");
    }

    expect(first.options.map(({ value }) => value)).toEqual([1, 0]);
    expect([first.value, first.stacked, cross.stacked]).toEqual([
      1,
      false,
      true,
    ]);

    first.set(0);
    cross.set("off");
    expect(readSettings().games.binairo.firstValue).toBe(0);
    expect(readSettings().games.nonogram.lineCross).toBe("off");
  });
});
