import type { SudokuTone } from "@miolos/play/sudoku/cell-view";
import type { CellHighlight } from "@miolos/play/sudoku/engine";
import { toneHighlight } from "@miolos/play/sudoku/highlights";
import { inkOnAccent } from "@miolos/ui/accents";
import type { Palette } from "@miolos/ui/tokens";

import { accentTint } from "../theme";
import { type } from "../ui/type";

function toneLook(palette: Palette, tone: SudokuTone) {
  const desk = {
    face: palette.paperDesk,
    edge: palette.line,
    ink: palette.ink,
    tint: null,
  };
  switch (tone) {
    case "given":
      return { ...desk, face: palette.paperTint, cut: type.cellGiven };
    case "violating":
      return {
        ...desk,
        edge: palette.accentApp,
        ink: palette.accentApp,
        cut: type.cellEntry,
      };
    case "hinted":
      return {
        ...desk,
        edge: palette.accentSudoku,
        ink: palette.accentSudokuText,
        tint: accentTint(palette, "sudoku", 0.1),
        cut: type.cellGiven,
      };
    case "entered":
      return {
        ...desk,
        edge: accentTint(palette, "sudoku", 0.5),
        ink: palette.accentSudoku,
        cut: type.sudokuEntry,
      };
    case "empty":
      return { ...desk, cut: type.cell };
  }
}

export function cellLook(
  palette: Palette,
  tone: SudokuTone,
  highlight: CellHighlight | null,
) {
  const look = { ...toneLook(palette, tone), caret: palette.accentSudoku };
  switch (toneHighlight(tone, highlight)) {
    case "unit":
      return {
        ...look,
        ink: tone === "entered" ? palette.accentSudokuText : look.ink,
        tint: accentTint(palette, "sudoku", 0.07),
      };
    case "same-digit":
      return {
        ...look,
        face: palette.accentSudoku,
        edge: palette.accentSudoku,
        ink: palette[inkOnAccent.sudoku],
        caret: palette[inkOnAccent.sudoku],
      };
    case null:
      return look;
  }
}
