import { useMemo } from "react";

import { useSettings } from "../settings/settings";
import { fadedCells, NO_CELLS, reachedCells } from "./shading";
import type { QueensPlayState } from "./state";

export function useQueensShading({
  size,
  regions,
  entries,
  selected,
  spotlight,
}: Pick<QueensPlayState, "size" | "regions" | "entries" | "selected"> & {
  readonly spotlight: readonly number[];
}): {
  readonly reach: ReadonlySet<number>;
  readonly faded: ReadonlySet<number>;
} {
  const { highlightRegion, fadeQueenLines } = useSettings().games.queens;
  const board = useMemo(() => ({ size, regions }), [size, regions]);
  const reach = useMemo(
    () =>
      highlightRegion && spotlight.length === 0
        ? reachedCells(board, selected, entries)
        : NO_CELLS,
    [highlightRegion, spotlight, board, selected, entries],
  );
  const faded = useMemo(
    () => (fadeQueenLines ? fadedCells(board, entries) : NO_CELLS),
    [fadeQueenLines, board, entries],
  );
  return { reach, faded };
}
