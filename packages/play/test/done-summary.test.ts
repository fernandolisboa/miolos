import { GAMES, type StatsResponse } from "@miolos/core";
import { describe, expect, it } from "vitest";

import { doneView, termoDoneView } from "../src/hub/done-summary";
import { thumbnailLayout } from "../src/hub/thumbnails";
import { messages } from "../src/i18n";
import { BLANK_VALUE } from "../src/play/blank-value";

const DATE = "2026-12-25";
const { hoje, games } = messages;

const stats = (patch: Partial<StatsResponse>) =>
  ({ date: DATE, todayTermoGuesses: null, ...patch }) as StatsResponse;

describe("doneView", () => {
  it("T-PLAY-S1321: a win shows its time, on the chip's side and in the label", () => {
    expect(
      doneView("binairo", { status: "completed", elapsedMs: 512_000 }),
    ).toEqual({
      chip: hoje.done,
      result: "08:32",
      label: hoje.doneAria(games.binairo.name, "08:32"),
    });
  });

  it("T-PLAY-S1322: a win with no time, and a loss, show no result", () => {
    expect(
      doneView("sudoku", { status: "completed", elapsedMs: undefined }),
    ).toEqual({
      chip: hoje.done,
      result: undefined,
      label: hoje.completedAria(games.sudoku.name),
    });
    expect(
      doneView("minesweeper", { status: "played", elapsedMs: undefined }),
    ).toEqual({
      chip: hoje.played,
      result: undefined,
      label: hoje.playedAria(games.minesweeper.name),
    });
  });

  it("T-PLAY-S1323: a Termo win shows its guesses, only from this day's statistics", () => {
    const plain = {
      chip: hoje.done,
      result: undefined,
      label: hoje.completedAria(games.termo.name),
    };
    expect(termoDoneView(stats({ todayTermoGuesses: 4 }), DATE)).toEqual({
      chip: hoje.done,
      result: "4/6",
      label: hoje.doneGuessesAria(games.termo.name, 4),
    });
    expect(
      termoDoneView(stats({ todayTermoGuesses: 4, date: "2026-12-24" }), DATE),
    ).toEqual(plain);
    expect(termoDoneView(null, DATE)).toEqual(plain);
    expect(termoDoneView(undefined, DATE)).toEqual({
      ...plain,
      result: BLANK_VALUE,
    });
  });
});

describe("thumbnailLayout", () => {
  it("T-PLAY-S1325: draws the edges between regions, and none on any other board", () => {
    const drawn = GAMES.filter(
      (game) => thumbnailLayout(game).boundaries !== "",
    );
    expect(drawn).toEqual(["queens"]);
    expect(thumbnailLayout("queens").boundaries).toMatchInlineSnapshot(
      `"M23 -1v12M11 11h12M23 11h12M11 11v12M-1 23h12M35 11v12M35 23h12M11 23v12M11 35h12M47 23v12M35 35h12M47 35h12M23 35v12M11 47h12M35 35v12M23 47h12M11 47v12"`,
    );
  });
});
