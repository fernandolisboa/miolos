import { useMemo } from "react";

import { wrongCells } from "../play/grid-hint";
import type { MistakeState } from "../play/mistakes";
import { useWrongCells } from "../play/use-wrong-cells";
import { useSettings } from "../settings/settings";
import { formedWrongCells, type Formed, type LineClues } from "./line-cross";

export interface PlacedRuns {
  readonly rows: readonly (readonly boolean[])[];
  readonly cols: readonly (readonly boolean[])[];
}

export interface PictureRules<M extends number, Run, C> {
  readonly formed: Formed<M, Run>;
  readonly placed: (clues: C, entries: readonly (M | null)[]) => PlacedRuns;
}

export function usePictureMarks<
  M extends number,
  Run,
  C extends LineClues<Run>,
>(
  clues: C,
  solution: readonly M[] | null,
  entries: readonly (M | null)[],
  mistakes: MistakeState,
  { formed, placed: placedIn }: PictureRules<M, Run, C>,
): {
  readonly wrong: ReadonlySet<number>;
  readonly placed: PlacedRuns | null;
} {
  const marked = useWrongCells("nonogram", solution, null, entries, mistakes);
  const { lineCross, strikePlacedRuns: strike } = useSettings().games.nonogram;
  const flag = lineCross === "flag";
  const wrong = useMemo(() => {
    if (!flag || solution === null) {
      return marked;
    }
    const flagged = formedWrongCells(
      clues,
      wrongCells(solution, null, entries),
      entries,
      formed,
    );
    return flagged.size === 0 ? marked : new Set([...marked, ...flagged]);
  }, [flag, marked, clues, solution, entries, formed]);
  const placed = useMemo(
    () => (strike ? placedIn(clues, entries) : null),
    [strike, placedIn, clues, entries],
  );
  return { wrong, placed };
}
