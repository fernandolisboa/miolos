import { routes } from "@miolos/play/i18n";
import type { Metadata } from "next";

import { SudokuFreeScreen } from "../../../src/free-play/sudoku-free-screen";

export const metadata: Metadata = {
  alternates: { canonical: routes.freePlaySudoku },
};

export default function FreePlaySudokuPage() {
  return <SudokuFreeScreen />;
}
