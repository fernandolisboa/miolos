import type { Box } from "@miolos/play/play/hint-card-place";

export const clamp = (low: number, size: number, high: number) =>
  Math.min(high, Math.max(low, size));

export const gridPoints = (size: number) =>
  Array.from({ length: size * size }, (_unused, index) => ({
    x: index % size,
    y: Math.floor(index / size),
  }));

export interface SquareGrid {
  readonly cell: number;
  readonly cellAt: (x: number, y: number) => number | null;
  readonly boxOf: (index: number) => Box;
}

export function squareGrid(
  columns: number,
  gap: number,
  side: number,
  rows = columns,
): SquareGrid {
  const cell = (side - gap * (columns - 1)) / columns;
  const pitch = cell + gap;

  const track = (at: number, count: number): number | null => {
    const step = Math.floor(at / pitch);
    return step >= 0 && step < count && at - step * pitch <= cell ? step : null;
  };

  return {
    cell,
    cellAt: (x, y) => {
      const column = track(x, columns);
      const row = track(y, rows);
      return column === null || row === null ? null : row * columns + column;
    },
    boxOf: (index) => {
      const left = (index % columns) * pitch;
      const top = Math.floor(index / columns) * pitch;
      return { left, top, right: left + cell, bottom: top + cell };
    },
  };
}
