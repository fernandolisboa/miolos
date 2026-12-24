import type { Box } from "@miolos/play/play/hint-card-place";

const SIDE = 9;
const BOX = 3;
const BOX_GAP = 8;

export const GAP = 3;
export const LINE = 2;

export function sudokuGrid(side: number, plain: boolean) {
  const wide = plain ? GAP : BOX_GAP;
  const cell = (side - 6 * GAP - 2 * wide) / SIDE;
  const start = (track: number) =>
    track * (cell + GAP) + Math.floor(track / BOX) * (wide - GAP);

  return {
    cell,
    boxOf: (index: number): Box => {
      const left = start(index % SIDE);
      const top = start(Math.floor(index / SIDE));
      return { left, top, right: left + cell, bottom: top + cell };
    },
  };
}

export const cellBox = (plain: boolean) => (index: number, side: number) =>
  sudokuGrid(side, plain).boxOf(index);

export function boxRules(side: number): string {
  const { boxOf } = sudokuGrid(side, false);
  return [BOX - 1, 2 * BOX - 1]
    .map((track) => {
      const at = boxOf(track).right + BOX_GAP / 2;
      return `M${at} 0V${side}M0 ${at}H${side}`;
    })
    .join("");
}

export function regionBorders(
  side: number,
  cells: readonly {
    readonly edgeRight: boolean;
    readonly edgeBottom: boolean;
  }[],
): string {
  const { boxOf } = sudokuGrid(side, true);
  const reach = (GAP + LINE) / 2;
  const from = (at: number) => Math.max(0, at - reach);
  const to = (at: number) => Math.min(side, at + reach);

  return cells
    .map(({ edgeRight, edgeBottom }, index) => {
      const { left, top, right, bottom } = boxOf(index);
      return [
        edgeRight ? `M${right + GAP / 2} ${from(top)}V${to(bottom)}` : "",
        edgeBottom ? `M${from(left)} ${bottom + GAP / 2}H${to(right)}` : "",
      ].join("");
    })
    .join("");
}

export function pencilStrokes(
  size: number,
  { main, anti }: { readonly main: boolean; readonly anti: boolean },
): string {
  const end = (size / 2) * (1 - 0.62);
  const far = size - end;
  return [
    main ? `M0 0L${end} ${end}M${size} ${size}L${far} ${far}` : "",
    anti ? `M${size} 0L${far} ${end}M0 ${size}L${end} ${far}` : "",
  ].join("");
}
