import type {
  ColoredNonogramClues,
  ColoredRun,
  PictureTone,
} from "@miolos/games/colored-nonogram";
import type { NonogramClues } from "@miolos/games/nonogram";
import { runLabel } from "@miolos/play/colored-nonogram/copy";

export interface RailRun {
  readonly length: number;
  readonly name: number | string;
  readonly tone: PictureTone | null;
}

export type Rail = readonly RailRun[];

export interface Rails {
  readonly size: number;
  readonly rows: readonly Rail[];
  readonly cols: readonly Rail[];
}

const DIGIT = 6.6;
const LINE = 11;
const CHIP = { width: 3, height: 2 };
const GAP = 2;
const PADDING = 4;

const EMPTY: Rail = [{ length: 0, name: 0, tone: null }];

export const drawnRuns = (rail: Rail): Rail =>
  rail.length === 0 ? EMPTY : rail;

export function runBox({ length, tone }: RailRun) {
  return {
    width: String(length).length * DIGIT + (tone === null ? 0 : CHIP.width),
    height: LINE + (tone === null ? 0 : CHIP.height),
  };
}

export function railSpace({ rows, cols }: Rails) {
  const longest = (rails: readonly Rail[], side: "width" | "height") =>
    Math.max(
      ...rails.map((rail) => {
        const runs = drawnRuns(rail);
        return (
          runs.reduce((sum, run) => sum + runBox(run)[side], 0) +
          GAP * (runs.length - 1)
        );
      }),
    ) + PADDING;
  return { width: longest(rows, "width"), height: longest(cols, "height") };
}

export const RAIL_STYLE = {
  row: {
    flexDirection: "row",
    justifyContent: "flex-end",
    alignItems: "center",
    gap: GAP,
    paddingRight: PADDING,
  },
  column: {
    justifyContent: "flex-end",
    alignItems: "center",
    gap: GAP,
    paddingBottom: PADDING,
  },
} as const;

export function classicRails({ size, rows, cols }: NonogramClues): Rails {
  const rail = (runs: readonly number[]): Rail =>
    runs.map((length) => ({ length, name: length, tone: null }));
  return { size, rows: rows.map(rail), cols: cols.map(rail) };
}

export function coloredRails({
  size,
  palette,
  rows,
  cols,
}: ColoredNonogramClues): Rails {
  const rail = (runs: readonly ColoredRun[]): Rail =>
    runs.map((run) => ({
      length: run.length,
      name: runLabel(palette, run),
      tone: palette[run.tone - 1] ?? null,
    }));
  return { size, rows: rows.map(rail), cols: cols.map(rail) };
}

export function emptyRails(size: number): Rails {
  const none = Array.from({ length: size }, () => []);
  return { size, rows: none, cols: none };
}
