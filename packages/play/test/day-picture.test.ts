import { describe, expect, it } from "vitest";

import { messages } from "../src/i18n";
import { dayPicture } from "../src/nonogram/day-picture";

const { reveal } = messages.games.nonogram;
const CELLS = [1, 0, 0, 1] as const;

describe("dayPicture", () => {
  it("T-PLAY-S1415: without a claim the picture is unnamed and in one tone", () => {
    expect(dayPicture(2, CELLS, undefined)).toEqual({
      size: 2,
      cells: CELLS,
      label: reveal.aria,
    });
  });

  it("T-PLAY-S1416: the claim names the picture and colours it", () => {
    expect(
      dayPicture(2, CELLS, {
        status: "completed",
        motifName: "gato",
        motifTones: "k..k",
      }),
    ).toEqual({
      size: 2,
      cells: CELLS,
      label: reveal.namedAria("gato"),
      name: "gato",
      lead: reveal.lead,
      tones: "k..k",
    });
  });
});
