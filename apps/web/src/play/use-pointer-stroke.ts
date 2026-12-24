import { pressOf, type Press } from "@miolos/play/play/brush";
import {
  createStrokeTracker,
  type StrokeHandlers,
} from "@miolos/play/play/stroke-tracker";
import {
  useEffect,
  useRef,
  useState,
  type MouseEvent as ReactMouseEvent,
  type PointerEvent as ReactPointerEvent,
} from "react";

import { capturePointer, cellIndexAt } from "./cell-index-at";
import { useContextMenuNet } from "./use-context-menu-net";

interface PointerStrokeHandlers {
  readonly onPointerDown: (e: ReactPointerEvent<HTMLDivElement>) => void;
  readonly onPointerMove: (e: ReactPointerEvent<HTMLDivElement>) => void;
  readonly onPointerUp: (e: ReactPointerEvent<HTMLDivElement>) => void;
  readonly onPointerCancel: (e: ReactPointerEvent<HTMLDivElement>) => void;
  readonly onLostPointerCapture: (e: ReactPointerEvent<HTMLDivElement>) => void;
  readonly onContextMenu: (e: ReactMouseEvent<HTMLDivElement>) => void;
}

export interface PointerStroke {
  readonly handlers: PointerStrokeHandlers;

  readonly clickPress: (event: { readonly detail: number }) => Press | null;
}

export function usePointerStroke(
  input: StrokeHandlers & {
    readonly painting: boolean;
    readonly straight?: { readonly size: number };
  },
): PointerStroke {
  const { painting, onStrokeStart, straight } = input;

  const [tracker] = useState(createStrokeTracker);
  const press = useRef<Press>("tap");
  const consumed = useRef(false);
  const paints = useRef(false);
  const strokePointer = useRef<number | null>(null);

  const detachWindowEnd = useRef<(() => void) | null>(null);

  const armWindowEnd = () => {
    const end = (native: PointerEvent) => {
      if (native.pointerId !== strokePointer.current) {
        return;
      }
      cancelStroke();
    };
    window.addEventListener("pointerup", end);
    window.addEventListener("pointercancel", end);
    detachWindowEnd.current = () => {
      window.removeEventListener("pointerup", end);
      window.removeEventListener("pointercancel", end);
      detachWindowEnd.current = null;
    };
  };

  const armContextNet = useContextMenuNet();

  useEffect(
    () => () => {
      detachWindowEnd.current?.();
    },
    [],
  );

  const onPointerDown = (event: ReactPointerEvent<HTMLDivElement>) => {
    const opened = pressOf(event);
    if (opened === null || strokePointer.current !== null) {
      return;
    }
    press.current = opened;
    if (opened === "right") {
      armContextNet();
    }
    strokePointer.current = event.pointerId;
    consumed.current = false;
    paints.current = painting;
    tracker.begin({
      index: cellIndexAt(event.clientX, event.clientY),
      at: { x: event.clientX, y: event.clientY },
      press: opened,
      painting,
      straight,
    });
    const captured = painting && capturePointer(event);
    if (!captured) {
      armWindowEnd();
    }
  };

  const onPointerMove = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (!paints.current || event.pointerId !== strokePointer.current) {
      return;
    }
    tracker.enter(
      cellIndexAt(event.clientX, event.clientY),
      { x: event.clientX, y: event.clientY },
      {
        ...input,
        onStrokeStart: (index, opened) => {
          consumed.current = true;
          onStrokeStart(index, opened);
        },
      },
    );
  };

  const releasePointer = () => {
    strokePointer.current = null;
    detachWindowEnd.current?.();
  };

  const cancelStroke = () => {
    tracker.cancel();
    releasePointer();
  };

  const endStroke = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (event.pointerId === strokePointer.current) {
      cancelStroke();
    }
  };

  const onPointerUp = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (event.pointerId !== strokePointer.current) {
      return;
    }
    releasePointer();
    if (tracker.end(cellIndexAt(event.clientX, event.clientY), input)) {
      consumed.current = true;
    }
  };

  return {
    handlers: {
      onPointerDown,
      onPointerMove,
      onPointerUp,
      onPointerCancel: endStroke,
      onLostPointerCapture: endStroke,
      onContextMenu: (event) => event.preventDefault(),
    },
    clickPress: (event) => {
      if (event.detail === 0) {
        return "tap";
      }
      const spent = consumed.current;
      consumed.current = false;
      return spent ? null : press.current;
    },
  };
}
