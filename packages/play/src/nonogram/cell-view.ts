import { messages } from "../i18n";
import { toRowColumn } from "../play/grid-hint";
import type { NonogramCellValue } from "./state";

export function nonogramCellLabel(
  index: number,
  size: number,
  {
    value,
    wrong,
  }: { readonly value: NonogramCellValue; readonly wrong: boolean },
): string {
  const { row, column } = toRowColumn(index, size);
  const label = messages.games.nonogram.play.cellAria(row, column, value);
  return wrong ? messages.play.wrongCell(label) : label;
}
