import type { Metadata } from "next";

import { SudokuFreeScreen } from "../../../src/free-play/sudoku-free-screen";
import { freePlayMetadata } from "../../../src/free-play/metadata";

export const metadata: Metadata = freePlayMetadata("sudoku");

export default function FreePlaySudokuPage() {
  return <SudokuFreeScreen />;
}
