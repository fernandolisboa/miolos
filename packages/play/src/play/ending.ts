import { useCallback, useState } from "react";

import { useSettings } from "../settings/settings";
import type { Point } from "./point";

export const ENDING_SPREAD_MS = 700;

export function useEndingGlow({
  over,
  won,
  motion,
}: {
  readonly over: boolean;
  readonly won: boolean;
  readonly motion: boolean;
}): { readonly glowing: boolean; readonly finish: () => void } {
  const { endAnimation } = useSettings();
  const [glowed, setGlowed] = useState(false);
  if (glowed && !over) {
    setGlowed(false);
  }
  const finish = useCallback(() => {
    setGlowed(true);
  }, []);
  return { glowing: over && won && endAnimation && motion && !glowed, finish };
}

export function waveDelays(
  cells: readonly Point[],
  origin: Point | null,
): readonly number[] {
  const { x, y } = origin ?? middleOf(cells);
  const distances = cells.map((cell) => Math.hypot(cell.x - x, cell.y - y));
  const far = Math.max(0, ...distances);
  return distances.map((distance) =>
    far === 0 ? 0 : Math.round((distance / far) * ENDING_SPREAD_MS),
  );
}

function middleOf(points: readonly Point[]): Point {
  const xs = points.map(({ x }) => x);
  const ys = points.map(({ y }) => y);
  return {
    x: (Math.min(...xs) + Math.max(...xs)) / 2,
    y: (Math.min(...ys) + Math.max(...ys)) / 2,
  };
}
