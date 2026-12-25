import type { FreeTermoDeps } from "@miolos/play/free-play/use-free-termo";

import { TermoFreeScreen } from "../free-play/termo-free-screen";

// .maestro names the words this seed draws.
export const PARTIDA_TERMO = { pickSeed: () => 487 } satisfies FreeTermoDeps;

export function PartidaTermo() {
  return <TermoFreeScreen deps={PARTIDA_TERMO} />;
}
