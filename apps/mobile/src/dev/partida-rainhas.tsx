import type { FreeQueensDeps } from "@miolos/play/free-play/use-free-queens";

import { generateQueensOffThread } from "../free-play/off-thread";
import { QueensFreeScreen } from "../free-play/queens-free-screen";

// The site's boards for this seed. .maestro names their cells by number.
export const PARTIDA_RAINHAS = {
  pickSeed: () => 484,
  generate: generateQueensOffThread,
} satisfies FreeQueensDeps;

export function PartidaRainhas() {
  return <QueensFreeScreen deps={PARTIDA_RAINHAS} />;
}
