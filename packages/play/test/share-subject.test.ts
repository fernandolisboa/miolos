import { describe, expect, it } from "vitest";

import type { PlayRecord } from "../src/play/play-record";
import { shareSubject } from "../src/play/share-text";

const DATE = "2026-12-25";
const STAMP = { elapsedMs: 90_000 };

describe("shareSubject", () => {
  it("T-PLAY-S1417: a stored Termo day is its own subject", () => {
    const stored = { game: "termo", date: DATE } as PlayRecord;
    expect(shareSubject("termo", DATE, stored, undefined)).toBe(stored);
  });

  it("T-PLAY-S1418: another stored day gives its date and time, over the stamp", () => {
    const stored = {
      game: "sudoku",
      date: DATE,
      elapsedMs: 61_000,
    } as PlayRecord;
    expect(shareSubject("sudoku", DATE, stored, STAMP)).toEqual({
      game: "sudoku",
      date: DATE,
      elapsedMs: 61_000,
      played: false,
    });
  });

  it("T-PLAY-S1419: with nothing stored the stamp answers, never for Termo", () => {
    expect(shareSubject("binairo", DATE, undefined, STAMP)).toEqual({
      game: "binairo",
      date: DATE,
      elapsedMs: 90_000,
      played: false,
    });
    expect(shareSubject("termo", DATE, undefined, STAMP)).toBeUndefined();
    expect(shareSubject("binairo", DATE, undefined, undefined)).toBeUndefined();
  });
});
