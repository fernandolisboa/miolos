import { waveDelays } from "@miolos/play/play/ending";
import type { Point } from "@miolos/play/play/point";
import { useState } from "react";

export function useWinWave({
  glowing,
  cells,
  painted,
  selected,
}: {
  readonly glowing: boolean;
  readonly cells: readonly Point[];
  readonly painted: number | null;
  readonly selected: number | null;
}): readonly number[] | null {
  const [delays, setDelays] = useState<readonly number[] | null>(null);
  // Kept from the moment the glow starts: lifting the finger changes both cells.
  if (glowing !== (delays !== null)) {
    const last = painted ?? selected;
    const origin = last === null ? null : (cells[last] ?? null);
    setDelays(glowing ? waveDelays(cells, origin) : null);
  }
  return delays;
}
