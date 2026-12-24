import type { Box } from "@miolos/play/play/hint-card-place";

export interface SquareGrid {
  readonly cell: number;
  readonly cellAt: (x: number, y: number) => number | null;
  readonly boxOf: (index: number) => Box;
}

export function squareGrid(
  size: number,
  gap: number,
  side: number,
): SquareGrid {
  const cell = (side - gap * (size - 1)) / size;
  const pitch = cell + gap;

  const track = (at: number): number | null => {
    const step = Math.floor(at / pitch);
    return step >= 0 && step < size && at - step * pitch <= cell ? step : null;
  };

  return {
    cell,
    cellAt: (x, y) => {
      const column = track(x);
      const row = track(y);
      return column === null || row === null ? null : row * size + column;
    },
    boxOf: (index) => {
      const left = (index % size) * pitch;
      const top = Math.floor(index / size) * pitch;
      return { left, top, right: left + cell, bottom: top + cell };
    },
  };
}
