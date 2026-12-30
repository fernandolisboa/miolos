import type { NonogramSize } from "@miolos/core";
import type { NonogramVariant } from "@miolos/play/free-play/catalog";
import type { Box } from "@miolos/play/play/hint-card-place";
import { spacing } from "@miolos/ui/tokens";
import { PixelRatio } from "react-native";

import { railSpace, type Rails } from "./rails";

export const RULES = { frame: 3, group: 2.5, hairline: 1 } as const;
const GROUP = 5;

export const startsGroup = (track: number) => track > 0 && track % GROUP === 0;

const ruleAt = (track: number) =>
  track === 0 ? RULES.frame : startsGroup(track) ? RULES.group : RULES.hairline;

export function cellInsets(index: number, size: number) {
  const column = index % size;
  const row = Math.floor(index / size);
  return {
    left: ruleAt(column),
    top: ruleAt(row),
    right: column === size - 1 ? RULES.frame : 0,
    bottom: row === size - 1 ? RULES.frame : 0,
  };
}

export interface PictureGrid {
  readonly columns: readonly number[];
  readonly rows: readonly number[];
  readonly cellAt: (x: number, y: number) => number | null;
  readonly boxOf: (index: number) => Box;
}

export function pictureGrid(rails: Rails, side: number): PictureGrid {
  const { size } = rails;
  const { width, height } = railSpace(rails);
  const cell = (side - width) / size;
  const edges = (from: number) =>
    Array.from({ length: size + 1 }, (_unused, track) =>
      PixelRatio.roundToNearestPixel(from + track * cell),
    );
  const columns = edges(width);
  const rows = edges(height);
  const track = (from: number, at: number) => {
    const found = Math.floor((at - from) / cell);
    return found >= 0 && found < size ? found : null;
  };

  return {
    columns,
    rows,
    cellAt: (x, y) => {
      const column = track(width, x);
      const row = track(height, y);
      return column === null || row === null ? null : row * size + column;
    },
    boxOf: (index) => {
      const column = index % size;
      const row = Math.floor(index / size);
      return {
        left: columns[column]!,
        top: rows[row]!,
        right: columns[column + 1]!,
        bottom: rows[row + 1]!,
      };
    },
  };
}

export const cellBox = (rails: Rails) => (index: number, side: number) =>
  pictureGrid(rails, side).boxOf(index);

// The site keeps this much for the tall clues, so a new board moves nothing.
const OVERHANG: Readonly<
  Record<NonogramVariant, Readonly<Record<NonogramSize, number>>>
> = {
  classico: { 5: 32, 8: 44, 10: 32, 15: 32 },
  cores: { 5: 34, 8: 44, 10: 54, 15: 42 },
};
const PHONE = 480;
const PHONE_PADDING = 6;

// A phone's board takes the whole width, and the page scrolls when it must.
export function pictureFit(
  rails: Rails,
  size: NonogramSize,
  variant: NonogramVariant,
  windowWidth: number,
) {
  const { width, height } = railSpace(rails);
  const taller = height - width;
  const phone = windowWidth <= PHONE;
  return {
    fit: {
      floor: phone ? windowWidth - 2 * spacing[4] : 280,
      // The card gives the wider clue rails its room, so the cells keep theirs.
      ...(phone ? { padding: PHONE_PADDING } : null),
      aspect: 1,
      overhang: Math.max(OVERHANG[variant][size], taller),
    },
    taller,
  };
}
