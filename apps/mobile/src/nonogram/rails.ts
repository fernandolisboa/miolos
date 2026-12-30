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
const CHIP = { width: 4, height: 2 };
const GAP = 2;
// Bare numbers side by side need more room than chips, or "2 2" reads as "22".
const BARE_ROW_GAP = 4;
const PADDING = 4;

const EMPTY: Rail = [{ length: 0, name: 0, tone: null }];

export const drawnRuns = (rail: Rail): Rail =>
  rail.length === 0 ? EMPTY : rail;

export const railGap = (kind: "row" | "column", rail: Rail): number =>
  kind === "row" && (rail[0]?.tone ?? null) === null ? BARE_ROW_GAP : GAP;

export function runBox({ length, tone }: RailRun) {
  return {
    width: String(length).length * DIGIT + (tone === null ? 0 : CHIP.width),
    height: LINE + (tone === null ? 0 : CHIP.height),
  };
}

export function railSpace({ rows, cols }: Rails) {
  const longest = (rails: readonly Rail[], kind: "row" | "column") =>
    Math.max(
      ...rails.map((rail) => {
        const runs = drawnRuns(rail);
        const side = kind === "row" ? "width" : "height";
        return (
          runs.reduce((sum, run) => sum + runBox(run)[side], 0) +
          railGap(kind, rail) * (runs.length - 1)
        );
      }),
    ) + PADDING;
  return { width: longest(rows, "row"), height: longest(cols, "column") };
}

export const RAIL_STYLE = {
  row: {
    flexDirection: "row",
    justifyContent: "flex-end",
    alignItems: "center",
    paddingRight: PADDING,
  },
  column: {
    justifyContent: "flex-end",
    alignItems: "center",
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
