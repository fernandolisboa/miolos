import {
  newMinesweeperGame,
  cycleMinesweeperMark,
  startMinesweeper,
} from "@miolos/games/minesweeper";
import { describe, expect, it, vi } from "vitest";

import { bestTimeLine } from "../src/free-play/best-time-line";
import { minesweeperLevelChoice } from "../src/free-play/minesweeper-choice";
import { sunkCells } from "../src/minesweeper/state";
import { minesweeperCellLabel, transposed } from "../src/minesweeper/view";

describe("a cell's spoken name (T-PLAY-S1240)", () => {
  it.each([
    ["hidden", "fechada"],
    [0, "vazia"],
    ["flag", "bandeira"],
    ["hit", "mina que explodiu"],
    [1, "1 mina em volta"],
    [3, "3 minas em volta"],
  ] as const)("names %s with its 1-based row and column", (view, what) => {
    expect(minesweeperCellLabel(2, 7, view)).toBe(`linha 2, coluna 7: ${what}`);
  });
});

describe("a turned field's index (T-PLAY-S1241)", () => {
  it("reads board columns as rows and comes back on 16 by 30", () => {
    expect(transposed(1, 16, 30)).toBe(16);
    expect(transposed(30, 16, 30)).toBe(1);
    for (let index = 0; index < 16 * 30; index += 1) {
      expect(transposed(transposed(index, 16, 30), 30, 16)).toBe(index);
    }
  });
});

describe("the cells a held press sinks (T-PLAY-S1242)", () => {
  const ready = newMinesweeperGame({ rows: 3, columns: 3, mines: 1 }, 1);

  it("sinks the cell itself in open mode and nothing in flag mode", () => {
    expect(sunkCells(ready, 4, { chord: false, mode: "open" })).toEqual([4]);
    expect(sunkCells(ready, 4, { chord: false, mode: "flag" })).toEqual([]);
  });

  it("sinks no flagged cell, pressed or not", () => {
    const flagged = cycleMinesweeperMark(ready, 4, false);
    expect(sunkCells(flagged, 4, { chord: false, mode: "open" })).toEqual([]);
  });

  it("sinks a chord's closed unflagged neighbours in either mode", () => {
    const game = cycleMinesweeperMark(
      startMinesweeper(
        {
          rows: 2,
          columns: 3,
          mines: [false, false, true, false, false, false],
          counts: [0, 1, 0, 0, 1, 1],
        },
        1,
      ),
      2,
      false,
    );
    expect(
      [...sunkCells(game, 1, { chord: true, mode: "flag" })].sort(),
    ).toEqual([0, 3, 4, 5]);
  });
});

describe("the level picker of free Campo Minado (T-PLAY-S1243)", () => {
  it("names each level with its size and hands back the chosen one", () => {
    const onSelect = vi.fn();
    const choice = minesweeperLevelChoice("expert", onSelect);
    expect(choice.selected).toBe("expert");
    expect(choice.options.map((option) => option.aria)).toEqual([
      "Nível: Iniciante, 9 por 9, 10 minas",
      "Nível: Intermediário, 16 por 16, 40 minas",
      "Nível: Especialista, 16 por 30, 99 minas",
      "Nível: Personalizado, linhas, colunas e minas à escolha",
    ]);
    choice.onSelect("custom");
    expect(onSelect).toHaveBeenCalledWith("custom");
  });
});

describe("the best-time line of the finished card (T-PLAY-S1244)", () => {
  it("says a new record, the stored best, or nothing", () => {
    expect(bestTimeLine({ best: 9, isNew: true })).toEqual({
      isNew: true,
      text: "Novo recorde!",
    });
    expect(bestTimeLine({ best: 83, isNew: false })).toEqual({
      isNew: false,
      text: "Melhor tempo: 01:23",
    });
    expect(bestTimeLine({ best: null, isNew: false })).toBeNull();
    expect(bestTimeLine(null)).toBeNull();
  });
});
