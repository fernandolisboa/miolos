import type { Metadata } from "next";

import { MinesweeperFreeScreen } from "../../../src/free-play/minesweeper-free-screen";
import { freePlayMetadata } from "../../../src/free-play/metadata";

export const metadata: Metadata = freePlayMetadata("minesweeper");

export default function FreePlayMinesweeperPage() {
  return <MinesweeperFreeScreen />;
}
