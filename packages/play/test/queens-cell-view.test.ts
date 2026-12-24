import { describe, expect, it } from "vitest";

import { queensCellLabel, regionEdges } from "../src/queens/cell-view";

describe("a Rainhas cell on any platform", () => {
  it("T-PLAY-S1110: a cell draws its region's top and left edges, and the board's own right and bottom ones", () => {
    const regions = [0, 0, 1, 0, 2, 1, 2, 2, 2];
    const drawn = regions.map((_region, index) =>
      Object.entries(regionEdges(index, 3, regions))
        .flatMap(([side, on]) => (on ? [side] : []))
        .join(" "),
    );

    expect(drawn).toEqual([
      "top left",
      "top",
      "top left right",
      "left",
      "top left",
      "left right",
      "top left bottom",
      "bottom",
      "top right bottom",
    ]);
  });

  it("T-PLAY-S1111: a cell is named by its place, region, mark, conflict and error", () => {
    const quiet = {
      size: 8,
      region: 3,
      value: null,
      conflict: false,
      wrong: false,
    };

    expect([
      queensCellLabel(0, quiet),
      queensCellLabel(9, { ...quiet, value: 0 }),
      queensCellLabel(63, { ...quiet, value: 1, conflict: true }),
      queensCellLabel(63, { ...quiet, value: 1, wrong: true }),
    ]).toEqual([
      "linha 1, coluna 1, região 4: vazia",
      "linha 2, coluna 2, região 4: marcada",
      "linha 8, coluna 8, região 4: rainha, em conflito",
      "linha 8, coluna 8, região 4: rainha, não bate com a solução",
    ]);
  });
});
