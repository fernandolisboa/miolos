import {
  customMinesweeperSize,
  MINESWEEPER_CUSTOM_LIMITS,
  MINESWEEPER_LEVELS,
} from "@miolos/games/minesweeper";

import {
  cardSide,
  drawnTracks,
  finishedWidth,
  gridWidth,
  minefieldGrid,
  wellMinHeight,
} from "../src/minesweeper/layout";

const { beginner, intermediate, expert } = MINESWEEPER_LEVELS;
const { rows: ROWS, columns: COLUMNS } = MINESWEEPER_CUSTOM_LIMITS;

const cardHeight = (side: number, { height }: { height: number }) =>
  side - gridWidth(side) + height;

const customs = [ROWS.min, 12, 17, ROWS.max].flatMap((rows) =>
  [COLUMNS.min, 11, 12, 16, COLUMNS.max].map((columns) =>
    customMinesweeperSize(rows, columns, 10),
  ),
);

describe("minefield layout", () => {
  it.each([
    ["Iniciante at 390x844", beginner, false, 358, 480, 352],
    ["Iniciante at 360x640", beginner, false, 328, 290, 284],
    ["Iniciante on a wide screen", beginner, false, 700, 900, 420],
    ["Intermediário at 390x844", intermediate, false, 358, 480, 436],
    ["Intermediário on a wide screen", intermediate, false, 700, 900, 676],
    ["Especialista, turned", expert, true, 358, 480, 436],
    ["a wide custom board", { rows: 9, columns: 30 }, false, 358, 480, 786],
    ["a tall custom board", { rows: 24, columns: 9 }, false, 358, 713, 287],
  ])(
    "T-MOB-S980 %s has a card as wide as its well's two sides allow",
    (_name, size, turned, width, height, side) => {
      expect(cardSide(drawnTracks(size, turned), { width, height })).toBe(side);
    },
  );

  it("T-MOB-S981 no board has a cell under 24 dp, or a card its well cuts", () => {
    const boards = [beginner, intermediate, ...customs];
    for (const width of [328, 358, 700]) {
      for (const size of boards) {
        for (const room of [0, 60, 300]) {
          const height = wellMinHeight(size.rows) + room;
          const side = cardSide(size, { width, height });
          const grid = minefieldGrid(size, false, gridWidth(side));
          expect(grid.cell).toBeGreaterThanOrEqual(24);
          // It is centred over the 6 dp its hard shadow needs.
          const card = cardHeight(side, grid);
          const top = (height - 6 - card) / 2;
          expect(top).toBeGreaterThan(-1);
          expect(top + card + 5).toBeLessThanOrEqual(height);
        }
      }
    }
  });

  it.each([
    ["Iniciante", beginner, false],
    ["Especialista, turned", expert, true],
    ["a wide custom board", customMinesweeperSize(12, 20, 30), false],
  ])("T-MOB-S982 finds every cell of %s from its box", (_n, size, turned) => {
    const grid = minefieldGrid(size, turned, 400);
    expect(grid.cells).toHaveLength(size.rows * size.columns);
    grid.cells.forEach(({ left, top, right, bottom }, index) => {
      expect(right - left).toBeCloseTo(grid.cell);
      expect(grid.cellAt(left + 0.1, top + 0.1)).toBe(index);
      expect(grid.cellAt(right + 0.9, bottom + 0.9)).toBe(index);
    });
    const last = grid.cells.at(-1)!;
    expect(last.right).toBeCloseTo(grid.width);
    expect(last.bottom).toBeCloseTo(grid.height);
    expect(grid.cellAt(-1, 5)).toBeNull();
    expect(grid.cellAt(5, grid.height + 2)).toBeNull();
    expect(grid.cellAt(grid.width + 2, 5)).toBeNull();
  });

  it("T-MOB-S983 Especialista is 30 rows of 16, and a cell is named by where it is drawn", () => {
    expect(drawnTracks(expert, true)).toEqual({ rows: 30, columns: 16 });
    const { cells, cellAt, cell } = minefieldGrid(expert, true, 400);
    // The board's second cell is under its first, and its second row beside it.
    expect(cells[1]).toMatchObject({ row: 2, column: 1, left: 0 });
    expect(cells[30]).toMatchObject({ row: 1, column: 2, top: 0 });
    expect(cells[479]).toMatchObject({ row: 30, column: 16 });
    expect(cellAt(cell * 1.5, 2)).toBe(30);
  });

  it("T-MOB-S984 the finished field takes the card's room, and at most 28 dp a cell", () => {
    expect(finishedWidth(9, 292)).toBe(250);
    expect(finishedWidth(16, 292)).toBe(290);
  });
});
