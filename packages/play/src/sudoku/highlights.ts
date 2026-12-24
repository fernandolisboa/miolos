import type { SudokuGrid, SudokuLayout } from "@miolos/games/sudoku";

import type { SudokuTone } from "./cell-view";
import {
  selectionHighlights,
  spotlightHighlights,
  type CellHighlight,
} from "./engine";
import { noteFocus } from "./notes";
import type { SudokuDigit } from "./state";

const NONE: ReadonlyMap<number, CellHighlight> = new Map();

export function boardHighlights({
  grid,
  layout,
  selected,
  locked,
  spotlight,
  enabled,
}: {
  readonly grid: SudokuGrid;
  readonly layout: SudokuLayout;
  readonly selected: number | null;
  readonly locked: SudokuDigit | null;
  readonly spotlight: readonly number[];
  readonly enabled: boolean;
}): {
  readonly highlights: ReadonlyMap<number, CellHighlight>;
  readonly noted: SudokuDigit | null;
} {
  if (spotlight.length > 0) {
    return { highlights: spotlightHighlights(spotlight), noted: null };
  }
  return enabled
    ? {
        highlights: selectionHighlights(grid, selected, layout),
        noted: noteFocus(grid, selected, locked),
      }
    : { highlights: NONE, noted: null };
}

export function toneHighlight(
  tone: SudokuTone,
  highlight: CellHighlight | null,
): CellHighlight | null {
  return tone === "violating" || tone === "hinted" ? null : highlight;
}
