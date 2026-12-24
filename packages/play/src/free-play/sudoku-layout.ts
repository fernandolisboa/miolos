import { CLASSIC_LAYOUT, type SudokuLayout } from "@miolos/games/sudoku";

import { messages } from "../i18n";
import type {
  sudokuHintExplanation,
  SudokuHintReason,
  SudokuUnitName,
} from "../sudoku/hint";

const SIDE = 9;

const copy = messages.freePlay.sudokuVariant;

interface SudokuCellMarks {
  readonly edgeRight: boolean;
  readonly edgeBottom: boolean;
  readonly diagonalMain: boolean;
  readonly diagonalAnti: boolean;
  readonly where: string | undefined;
}

interface SudokuLayoutMarks {
  readonly boxes: boolean;
  readonly cells: readonly SudokuCellMarks[];
}

export function isBoxLayout(layout: SudokuLayout): boolean {
  return layout.regions.every(
    (region, index) => region === CLASSIC_LAYOUT.regions[index],
  );
}

function extraUnitsThrough(layout: SudokuLayout, index: number): number {
  return layout.extraUnits.filter((unit) => unit.includes(index)).length;
}

function whereLabel(
  boxes: boolean,
  region: number,
  diagonals: number,
): string | undefined {
  if (!boxes) {
    return copy.region(region + 1);
  }
  return diagonals === 0 ? undefined : copy.diagonals(diagonals);
}

export function sudokuLayoutMarks(
  layout: SudokuLayout,
): SudokuLayoutMarks | undefined {
  const boxes = isBoxLayout(layout);
  if (boxes && layout.extraUnits.length === 0) {
    return undefined;
  }
  const { regions } = layout;
  const cells = regions.map((region, index) => {
    const row = Math.floor(index / SIDE);
    const column = index % SIDE;
    const diagonals = extraUnitsThrough(layout, index);
    return {
      edgeRight: !boxes && column < SIDE - 1 && regions[index + 1] !== region,
      edgeBottom: !boxes && row < SIDE - 1 && regions[index + SIDE] !== region,
      diagonalMain: diagonals > 0 && row === column,
      diagonalAnti: diagonals > 0 && row + column === SIDE - 1,
      where: whereLabel(boxes, region, diagonals),
    };
  });
  return { boxes, cells };
}

function unitNamesAt(
  layout: SudokuLayout,
  index: number,
): readonly SudokuUnitName[] {
  return [
    "row",
    "column",
    isBoxLayout(layout) ? "box" : "region",
    ...Array.from(
      { length: extraUnitsThrough(layout, index) },
      (): SudokuUnitName => "diagonal",
    ),
  ];
}

// see ADR-0131: a value import of sudoku/hint here costs the daily /sudoku 0.9 KB
export function namedHint(
  reason: SudokuHintReason | null,
  layout: SudokuLayout,
): {
  readonly reason: Parameters<typeof sudokuHintExplanation>[0];
  readonly units: readonly SudokuUnitName[] | undefined;
} {
  if (reason?.kind !== "step") {
    return { reason, units: undefined };
  }
  const { step } = reason;
  const region = isBoxLayout(layout) ? "box" : "region";
  return {
    reason: {
      kind: "step",
      step: {
        ...step,
        unit: step.unit?.kind === "box" ? { kind: region } : step.unit,
      },
    },
    units: unitNamesAt(layout, step.index),
  };
}
