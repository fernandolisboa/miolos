import type { PictureTone } from "@miolos/games/colored-nonogram";

import { messages } from "../i18n";
import { nonogramCellLabel } from "../nonogram/cell-view";
import { toRowColumn } from "../play/grid-hint";
import { coloredCopy, toneName } from "./copy";

export function coloredCellLabel(
  index: number,
  size: number,
  {
    palette,
    value,
    wrong,
  }: {
    readonly palette: readonly PictureTone[];
    readonly value: number | null;
    readonly wrong: boolean;
  },
): string {
  if (value === null || value === 0) {
    return nonogramCellLabel(index, size, { value, wrong });
  }
  const { row, column } = toRowColumn(index, size);
  const label = coloredCopy.cellAria(row, column, toneName(palette, value));
  return wrong ? messages.play.wrongCell(label) : label;
}
