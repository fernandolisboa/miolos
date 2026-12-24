import { wrongCells } from "@miolos/play/play/grid-hint";
import type { MistakeState } from "@miolos/play/play/mistakes";
import { useSettings } from "@miolos/play/settings/settings";
import { useMemo } from "react";

import { useWrongCells } from "@miolos/play/play/use-wrong-cells";
import { formedWrongCells, type Formed, type LineClues } from "./line-cross";

export function usePictureWrongCells<M extends number, Run>(
  clues: LineClues<Run>,
  solution: readonly M[] | null,
  entries: readonly (M | null)[],
  mistakes: MistakeState,
  formed: Formed<M, Run>,
): ReadonlySet<number> {
  const wrong = useWrongCells("nonogram", solution, null, entries, mistakes);
  const flag = useSettings().games.nonogram.lineCross === "flag";
  return useMemo(() => {
    if (!flag || solution === null) {
      return wrong;
    }
    const flagged = formedWrongCells(
      clues,
      wrongCells(solution, null, entries),
      entries,
      formed,
    );
    return flagged.size === 0 ? wrong : new Set([...wrong, ...flagged]);
  }, [flag, wrong, clues, solution, entries, formed]);
}
