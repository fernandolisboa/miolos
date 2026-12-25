import type { MinesweeperDeps } from "@miolos/play/free-play/use-free-minesweeper";

import { MinesweeperFreeScreen } from "../free-play/minesweeper-free-screen";

// The site's fields for this seed. .maestro names their cells by number.
export const PARTIDA_CAMPO_MINADO = {
  pickSeed: () => 3863,
} satisfies MinesweeperDeps;

export function PartidaCampoMinado() {
  return <MinesweeperFreeScreen deps={PARTIDA_CAMPO_MINADO} />;
}
