import { messages } from "../i18n";
import { toRowColumn } from "../play/grid-hint";
import type { SudokuDigit } from "./state";

const SIDE = 9;

const copy = messages.games.sudoku.play;

export type SudokuTone = "given" | "violating" | "hinted" | "entered" | "empty";

export function sudokuTone({
  given,
  value,
  invalid,
  hinted,
}: {
  readonly given: boolean;
  readonly value: number | null;
  readonly invalid: boolean;
  readonly hinted: boolean;
}): SudokuTone {
  if (invalid) {
    return "violating";
  }
  if (hinted) {
    return "hinted";
  }
  if (given) {
    return "given";
  }
  return value === null ? "empty" : "entered";
}

export function sudokuCellLabel(
  index: number,
  {
    given,
    value,
    invalid,
    wrong,
    notes,
    where,
  }: {
    readonly given: boolean;
    readonly value: number | null;
    readonly invalid: boolean;
    readonly wrong: boolean;
    readonly notes: readonly SudokuDigit[];
    readonly where: string | undefined;
  },
): string {
  const { row, column } = toRowColumn(index, SIDE);
  const label = invalid
    ? copy.cellInvalidAria(row, column, value, where)
    : given && value !== null
      ? copy.cellGivenAria(row, column, value, where)
      : copy.cellAria(row, column, value, where);
  const named = notes.length > 0 ? copy.cellNotesAria(label, notes) : label;
  return wrong ? messages.play.wrongCell(named) : named;
}
