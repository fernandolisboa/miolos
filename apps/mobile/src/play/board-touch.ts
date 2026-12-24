import {
  createStrokeTracker,
  type StrokeHandlers,
} from "@miolos/play/play/stroke-tracker";
import type { Point } from "@miolos/play/play/point";
import { useMemo, useRef, useState } from "react";
import {
  usePanGesture,
  type GestureTouchEvent,
  type PanGesture,
} from "react-native-gesture-handler";

// Less than any cell, so a straight stroke skips none.
const STEP = 8;

function pointsTo(from: Point, to: Point): readonly Point[] {
  const steps = Math.max(
    1,
    Math.ceil(Math.hypot(to.x - from.x, to.y - from.y) / STEP),
  );
  return Array.from({ length: steps }, (_unused, at) => {
    const part = (at + 1) / steps;
    return {
      x: from.x + (to.x - from.x) * part,
      y: from.y + (to.y - from.y) * part,
    };
  });
}

export function useBoardTouch({
  cellAt,
  painting,
  straight,
  onTap,
  onStrokeStart,
  onPaintOver,
  onStrokeEnd,
}: {
  readonly cellAt: (x: number, y: number) => number | null;
  readonly painting: boolean;
  readonly straight?: number | undefined;
} & StrokeHandlers): {
  readonly gesture: PanGesture;
  readonly pressed: number | null;
  readonly painted: number | null;
} {
  const [tracker] = useState(createStrokeTracker);
  const [pressed, setPressed] = useState<number | null>(null);
  const [painted, setPainted] = useState<number | null>(null);
  const finger = useRef<number | null>(null);
  const lastAt = useRef<Point>({ x: 0, y: 0 });

  // One config for as long as its inputs hold: each new one crosses to native.
  const config = useMemo(() => {
    const to = {
      onTap,
      onStrokeStart,
      onPaintOver: (index: number) => {
        setPainted(index);
        onPaintOver(index);
      },
      onStrokeEnd,
    };
    const followed = ({ changedTouches }: GestureTouchEvent) =>
      changedTouches.find(({ id }) => id === finger.current);
    const follow = (touch: Point) => {
      for (const point of pointsTo(lastAt.current, touch)) {
        tracker.enter(cellAt(point.x, point.y), point, to);
      }
      lastAt.current = touch;
    };
    const lift = () => {
      finger.current = null;
      setPressed(null);
      setPainted(null);
    };

    return {
      minDistance: 0,
      disableReanimated: true,
      onTouchesDown: ({ changedTouches: [touch] }: GestureTouchEvent) => {
        if (finger.current !== null || touch === undefined) {
          return;
        }
        finger.current = touch.id;
        lastAt.current = touch;
        const index = cellAt(touch.x, touch.y);
        tracker.begin({
          index,
          at: touch,
          press: "tap",
          painting,
          straight: straight === undefined ? undefined : { size: straight },
        });
        setPressed(index);
      },
      onTouchesMove: (event: GestureTouchEvent) => {
        const touch = followed(event);
        if (touch !== undefined) {
          follow(touch);
        }
      },
      onTouchesUp: (event: GestureTouchEvent) => {
        const touch = followed(event);
        if (touch !== undefined) {
          follow(touch);
          lift();
          tracker.end(cellAt(touch.x, touch.y), to);
        }
      },
      onTouchesCancel: () => {
        lift();
        tracker.cancel();
      },
    };
  }, [
    tracker,
    cellAt,
    painting,
    straight,
    onTap,
    onStrokeStart,
    onPaintOver,
    onStrokeEnd,
  ]);

  return { gesture: usePanGesture(config), pressed, painted };
}
