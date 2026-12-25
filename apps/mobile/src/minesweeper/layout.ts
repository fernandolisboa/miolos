import type { MinesweeperSize } from "@miolos/games/minesweeper";
import { transposed } from "@miolos/play/minesweeper/view";
import type { Box } from "@miolos/play/play/hint-card-place";

import { squareGrid } from "../play/square-grid";
import type { Size } from "../play/use-measured";

export type Tracks = Pick<MinesweeperSize, "rows" | "columns">;

export const CARD_PADDING = 16;
export const SHADOW = 5;
export const SHADOW_ROOM = 6;
export const FRAME = 1;
const GAP = 1;
const CHROME = 2 * (CARD_PADDING + 1 + FRAME);
const SMALLEST_PITCH = 24 + GAP;
const LARGEST_PITCH = 40;
const FINISHED = 28;

export const drawnTracks = (
  { rows, columns }: Tracks,
  turned: boolean,
): Tracks => (turned ? { rows: columns, columns: rows } : { rows, columns });

export const wellMinHeight = (rows: number) =>
  rows * SMALLEST_PITCH + CHROME + SHADOW_ROOM;

export function cardSide({ rows, columns }: Tracks, well: Size): number {
  const width = well.width - SHADOW_ROOM;
  const height = well.height - SHADOW_ROOM;
  // The chrome does not shrink with the cells, so a wide card is taller than its share.
  const fitting = ((height - CHROME + GAP) * columns) / rows + CHROME - GAP;
  return Math.max(
    columns * SMALLEST_PITCH + CHROME,
    Math.min(
      width,
      (height * columns) / rows,
      fitting,
      Math.max(420, columns * LARGEST_PITCH + CHROME),
    ),
  );
}

export const gridWidth = (side: number) => side - CHROME;

export const finishedWidth = (columns: number, room: number) =>
  Math.min(room, columns * FINISHED) - 2 * FRAME;

export interface FieldCell extends Box {
  readonly row: number;
  readonly column: number;
}

export function minefieldGrid(size: Tracks, turned: boolean, width: number) {
  const { rows, columns } = drawnTracks(size, turned);
  const { cell, boxOf } = squareGrid(columns, GAP, width, rows);
  // A gap opens the cell before it: at 24 dp a cell, one touch in twelve lands in one.
  const { cellAt } = squareGrid(columns, 0, width + GAP, rows);
  const cells = Array.from(
    { length: rows * columns },
    (_unused, index): FieldCell => {
      const drawn = turned ? transposed(index, size.rows, size.columns) : index;
      return {
        ...boxOf(drawn),
        row: Math.floor(drawn / columns) + 1,
        column: (drawn % columns) + 1,
      };
    },
  );

  return {
    cell,
    cells,
    width,
    height: rows * (cell + GAP) - GAP,
    cellAt: (x: number, y: number) => {
      const drawn = cellAt(x, y);
      return drawn === null || !turned
        ? drawn
        : transposed(drawn, rows, columns);
    },
  };
}
