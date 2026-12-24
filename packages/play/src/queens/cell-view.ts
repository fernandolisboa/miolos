import { messages } from "../i18n";
import { toRowColumn } from "../play/grid-hint";
import type { QueensCellValue } from "./state";

export function queensCellLabel(
  index: number,
  {
    size,
    region,
    value,
    conflict,
    wrong,
  }: {
    readonly size: number;
    readonly region: number;
    readonly value: QueensCellValue;
    readonly conflict: boolean;
    readonly wrong: boolean;
  },
): string {
  const { row, column } = toRowColumn(index, size);
  const label = messages.games.queens.play.cellAria(
    row,
    column,
    region + 1,
    value,
    conflict,
  );
  return wrong ? messages.play.wrongCell(label) : label;
}

export function regionEdges(
  index: number,
  size: number,
  regions: readonly number[],
) {
  const row = Math.floor(index / size);
  const column = index % size;
  const region = regions[index];
  return {
    top: row === 0 || regions[index - size] !== region,
    left: column === 0 || regions[index - 1] !== region,
    right: column === size - 1,
    bottom: row === size - 1,
  };
}
