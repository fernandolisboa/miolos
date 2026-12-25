import type { ReactNode } from "react";

import type { Game } from "@miolos/core";
import {
  CELL,
  CELL_LINES,
  thumbnailLayout,
  THUMBNAILS,
  type CellKind,
  type Mark,
  type ThumbnailCell,
} from "@miolos/play/hub/thumbnails";
import { MINE_GLYPHS } from "@miolos/ui/mine-glyphs";

import { accentVars } from "../play/accent";
import styles from "./game-thumbnail.module.css";

const DRAWN: Partial<Record<CellKind, ReactNode>> = {
  absent: <path className={styles.strike} d={CELL_LINES.strike} />,
  present: <path className={styles.underline} d={CELL_LINES.underline} />,
  cover: (
    <>
      <path className={styles.bevelLight} d={CELL_LINES.light} />
      <path className={styles.bevelDark} d={CELL_LINES.dark} />
    </>
  ),
};

const MARKS: Record<Mark, ReactNode> = {
  crown: (
    <svg
      className={styles.crown}
      x="2"
      y="2"
      width="6"
      height="6"
      viewBox="0 0 24 24"
    >
      <path d="M4 18 2.5 8l5 4L12 4l4.5 8 5-4L20 18Z" />
      <rect x="4" y="19.5" width="16" height="2.5" rx="1" />
    </svg>
  ),
  flag: (
    <svg x="1.4" y="1.4" width="7.2" height="7.2" viewBox="0 0 24 24">
      <path className={styles.pole} d={MINE_GLYPHS.pole} />
      <path className={styles.pennant} d={MINE_GLYPHS.cloth} />
    </svg>
  ),
};

function Cell({
  cell,
  x,
  y,
  radius,
}: {
  readonly cell: ThumbnailCell;
  readonly x: number;
  readonly y: number;
  readonly radius: number;
}) {
  return (
    <g
      className={styles[cell.kind]}
      transform={`translate(${String(x)} ${String(y)})`}
    >
      <rect className={styles.tile} width={CELL} height={CELL} rx={radius} />
      {cell.glyph !== undefined && (
        <text
          className={/\d/.test(cell.glyph) ? styles.numeral : styles.letter}
          x={CELL / 2}
          y={CELL / 2}
        >
          {cell.glyph}
        </text>
      )}
      {DRAWN[cell.kind]}
      {cell.mark !== undefined && MARKS[cell.mark]}
    </g>
  );
}

export function GameThumbnail({ game }: { readonly game: Game }) {
  const { tilt, outlined, ruled, cells } = THUMBNAILS[game];
  const { viewBox, edge, radius, boundaries, at } = thumbnailLayout(game);

  return (
    <span
      aria-hidden
      className={styles.frame}
      style={{ ...accentVars(game), rotate: `${String(tilt)}deg` }}
    >
      <svg className={styles.board} viewBox={viewBox}>
        {ruled && <rect className={styles.rules} {...edge} />}
        {cells.map((cell, index) => (
          <Cell key={index} cell={cell} {...at(index)} radius={radius} />
        ))}
        {boundaries !== "" && (
          <path className={styles.boundary} d={boundaries} />
        )}
        {outlined && <rect className={styles.outline} {...edge} rx="2" />}
      </svg>
    </span>
  );
}
