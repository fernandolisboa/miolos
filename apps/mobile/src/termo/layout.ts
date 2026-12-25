import { WORD_LENGTH, type TermoVariant } from "@miolos/games/termo";
import type { Point } from "@miolos/play/play/point";
import { spacing } from "@miolos/ui/tokens";

import type { Fit } from "../play/board-well";
import { clamp } from "../play/square-grid";

interface TermoLayout {
  readonly titled: boolean;
  readonly across: number;
  readonly fit: Fit;
  readonly padding: number;
  readonly tileGap: number;
  readonly noticeHeight: number;
  readonly keyboardGap: number;
  readonly finishedWidth: number;
}

const DUETO: TermoLayout = {
  titled: true,
  across: 2,
  fit: { aspect: 1.39, floor: 235, max: 560 },
  padding: 6,
  tileGap: 3,
  noticeHeight: 36,
  keyboardGap: spacing[5],
  finishedWidth: 224,
};

export const TERMO_LAYOUT: Readonly<Record<TermoVariant, TermoLayout>> = {
  classico: {
    ...DUETO,
    across: 1,
    fit: { aspect: 0.83, floor: 338, max: 360 },
    padding: 10,
    finishedWidth: 200,
  },
  dueto: DUETO,
  quarteto: {
    ...DUETO,
    titled: false,
    fit: { aspect: 0.555, floor: 505, max: 560 },
    tileGap: 2,
    noticeHeight: 28,
    keyboardGap: 0,
  },
};

const CARD_BORDER = 1;
const FINISHED_GAP = 8;

export interface TermoGrid {
  readonly across: number;
  readonly tile: number;
  readonly tileGap: number;
  readonly rowGap: number;
  readonly columnGap: number;
  readonly fontSize: number;
}

function termoGrid(
  width: number,
  inner: number,
  { across, ...gaps }: Omit<TermoGrid, "tile" | "fontSize">,
): TermoGrid {
  const board = (inner - (across - 1) * gaps.columnGap) / across;
  return {
    across,
    ...gaps,
    tile: (board - (WORD_LENGTH - 1) * gaps.tileGap) / WORD_LENGTH,
    fontSize: clamp(14, (width * 0.105) / across, 34),
  };
}

export function cardGrid(variant: TermoVariant, side: number): TermoGrid {
  const { across, padding, tileGap } = TERMO_LAYOUT[variant];
  return termoGrid(side, side - 2 * (padding + CARD_BORDER), {
    across,
    tileGap,
    rowGap: 6,
    columnGap: 10,
  });
}

export function finishedGrid(variant: TermoVariant): TermoGrid {
  const { across, finishedWidth } = TERMO_LAYOUT[variant];
  return termoGrid(finishedWidth, finishedWidth, {
    across,
    tileGap: 3,
    rowGap: FINISHED_GAP,
    columnGap: FINISHED_GAP,
  });
}

export function tilePoints(
  { across, tile, tileGap, rowGap, columnGap }: TermoGrid,
  boards: number,
  rows: number,
): readonly Point[] {
  const pitch = tile + tileGap;
  const boardWidth = WORD_LENGTH * pitch - tileGap + columnGap;
  const boardHeight = rows * pitch - tileGap + rowGap;
  const tiles = rows * WORD_LENGTH;
  return Array.from({ length: boards * tiles }, (_unused, index) => {
    const board = Math.floor(index / tiles);
    const at = index % tiles;
    return {
      x: (board % across) * boardWidth + (at % WORD_LENGTH) * pitch,
      y:
        Math.floor(board / across) * boardHeight +
        Math.floor(at / WORD_LENGTH) * pitch,
    };
  });
}

export function inRows(count: number, across: number): readonly number[][] {
  return Array.from({ length: Math.ceil(count / across) }, (_unused, row) =>
    Array.from({ length: across }, (_none, at) => row * across + at),
  );
}
