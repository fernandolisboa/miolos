import type { Press } from "./brush";
import type { Point } from "./point";
import {
  cellsAfter,
  projectOnLine,
  strokeAxis,
  type StrokeAxis,
} from "./straight-stroke";

export interface StrokeHandlers {
  readonly onTap: (index: number, press: Press) => void;
  readonly onStrokeStart: (index: number, press: Press) => void;
  readonly onPaintOver: (index: number) => void;
  readonly onStrokeEnd?: ((index: number) => void) | undefined;
}

export interface StrokeStart {
  readonly index: number | null;
  readonly at: Point;
  readonly press: Press;
  readonly painting: boolean;
  readonly straight?: { readonly size: number } | undefined;
}

export interface StrokeTracker {
  readonly begin: (start: StrokeStart) => void;
  readonly enter: (index: number | null, at: Point, to: StrokeHandlers) => void;
  readonly end: (
    index: number | null,
    to: StrokeHandlers,
  ) => "tap" | "stroke" | null;
  readonly cancel: () => void;
}

interface Stroke {
  readonly press: Press;
  readonly painting: boolean;
  readonly size: number | undefined;
  start: number | null;
  last: number | null;
  anchor: Point;
  axis: StrokeAxis | null;
  dragged: boolean;
}

export function createStrokeTracker(): StrokeTracker {
  let stroke: Stroke | null = null;

  return {
    begin: ({ index, at, press, painting, straight }) => {
      stroke = {
        press,
        painting,
        size: straight?.size,
        start: index,
        last: index,
        anchor: at,
        axis: null,
        dragged: false,
      };
    },
    enter: (index, at, to) => {
      if (
        stroke === null ||
        !stroke.painting ||
        index === null ||
        index === stroke.last
      ) {
        return;
      }
      const { press, size, start } = stroke;
      if (start === null) {
        stroke.start = index;
        stroke.last = index;
        stroke.anchor = at;
        stroke.dragged = true;
        to.onStrokeStart(index, press);
        return;
      }
      if (!stroke.dragged) {
        stroke.dragged = true;
        to.onStrokeStart(start, press);
      }
      if (size === undefined) {
        stroke.last = index;
        to.onPaintOver(index);
        return;
      }
      stroke.axis ??= strokeAxis(size, start, index, {
        x: at.x - stroke.anchor.x,
        y: at.y - stroke.anchor.y,
      });
      const target = projectOnLine(size, start, stroke.axis, index);
      const cells = cellsAfter(size, stroke.axis, stroke.last ?? start, target);
      stroke.last = target;
      for (const cell of cells) {
        to.onPaintOver(cell);
      }
    },
    end: (index, to) => {
      if (stroke === null) {
        return null;
      }
      const { press, size, start, last, dragged } = stroke;
      stroke = null;
      const tapped = !dragged && start !== null && index === start;
      if (tapped) {
        to.onTap(start, press);
      }
      const settled = size !== undefined && dragged ? last : index;
      if (settled !== null) {
        to.onStrokeEnd?.(settled);
      }
      return tapped ? "tap" : dragged ? "stroke" : null;
    },
    cancel: () => {
      stroke = null;
    },
  };
}
