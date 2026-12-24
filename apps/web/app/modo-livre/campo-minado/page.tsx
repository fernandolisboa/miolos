import { routes } from "@miolos/play/i18n";
import type { Metadata } from "next";

import { MinesweeperFreeScreen } from "../../../src/free-play/minesweeper-free-screen";

export const metadata: Metadata = {
  alternates: { canonical: routes.freePlayMinesweeper },
};

export default function FreePlayMinesweeperPage() {
  return <MinesweeperFreeScreen />;
}
