import { generateCrossword } from "@miolos/games/crossword";
import type { FreeCrosswordDeps } from "@miolos/play/free-play/use-free-crossword";
import { useState } from "react";

import { CrosswordFreeScreen } from "../free-play/crossword-free-screen";

// .maestro names this board's cells and letters. The same size asked twice in a
// row is *Mais uma*: it never comes, to photograph the wait.
export function partidaCruzadinha(): Required<FreeCrosswordDeps> {
  let last: number | undefined;
  return {
    pickSeed: () => 486,
    generate: (seed, size) => {
      if (size === last) {
        return new Promise(() => undefined);
      }
      last = size;
      return generateCrossword(seed, size);
    },
  };
}

export function PartidaCruzadinha() {
  const [deps] = useState(partidaCruzadinha);
  return <CrosswordFreeScreen deps={deps} />;
}
