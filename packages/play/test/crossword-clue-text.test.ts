import { describe, expect, it } from "vitest";

import {
  clueBarText,
  clueListText,
  clueName,
} from "../src/crossword/cell-view";

const CLUE = {
  number: 3,
  direction: "across",
  row: 0,
  col: 0,
  length: 5,
  clue: "Troncos cortados",
} as const;

describe("the clue's two texts", () => {
  it("T-PLAY-S1600 the list leaves the direction to its heading", () => {
    expect(clueListText(CLUE)).toBe("3 · Troncos cortados");
  });

  it("T-PLAY-S1601 the bar and a reader keep it", () => {
    expect(clueName(CLUE)).toBe("3 horizontal · Troncos cortados");
    expect(clueBarText([CLUE], 0, "across", 5)).toBe(clueName(CLUE));
  });
});
