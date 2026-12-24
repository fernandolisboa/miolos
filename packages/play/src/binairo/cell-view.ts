import { BINAIRO_SIZE } from "@miolos/games/binairo";

import { messages } from "../i18n";
import { toRowColumn } from "../play/grid-hint";
import type { CellValue } from "./state";

const copy = messages.games.binairo.play;

export type BinairoTone =
  "given" | "violating" | "hinted" | "entered" | "empty";

export function binairoTone({
  given,
  value,
  invalid,
  hinted,
}: {
  readonly given: CellValue;
  readonly value: CellValue;
  readonly invalid: boolean;
  readonly hinted: boolean;
}): BinairoTone {
  if (given !== null) {
    return "given";
  }
  if (invalid) {
    return "violating";
  }
  if (hinted) {
    return "hinted";
  }
  return value === null ? "empty" : "entered";
}

export function binairoCellLabel(
  index: number,
  {
    given,
    value,
    invalid,
    wrong,
  }: {
    readonly given: CellValue;
    readonly value: CellValue;
    readonly invalid: boolean;
    readonly wrong: boolean;
  },
): string {
  const { row, column } = toRowColumn(index, BINAIRO_SIZE);
  if (given !== null) {
    return copy.cellGivenAria(row, column, given);
  }
  const label = invalid
    ? copy.cellInvalidAria(row, column, value)
    : copy.cellAria(row, column, value);
  return wrong ? messages.play.wrongCell(label) : label;
}
