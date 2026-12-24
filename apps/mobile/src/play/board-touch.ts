import {
  createStrokeTracker,
  type StrokeHandlers,
} from "@miolos/play/play/stroke-tracker";
import { useMemo, useRef, useState } from "react";
import {
  usePanGesture,
  type GestureTouchEvent,
  type PanGesture,
} from "react-native-gesture-handler";

export function useBoardTouch({
  cellAt,
  painting,
  onTap,
  onStrokeStart,
  onPaintOver,
  onStrokeEnd,
}: {
  readonly cellAt: (x: number, y: number) => number | null;
  readonly painting: boolean;
} & StrokeHandlers): {
  readonly gesture: PanGesture;
  readonly pressed: number | null;
  readonly painted: number | null;
} {
  const [tracker] = useState(createStrokeTracker);
  const [pressed, setPressed] = useState<number | null>(null);
  const [painted, setPainted] = useState<number | null>(null);
  const finger = useRef<number | null>(null);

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
        const index = cellAt(touch.x, touch.y);
        tracker.begin({ index, at: touch, press: "tap", painting });
        setPressed(index);
      },
      onTouchesMove: (event: GestureTouchEvent) => {
        const touch = followed(event);
        if (touch !== undefined) {
          tracker.enter(cellAt(touch.x, touch.y), touch, to);
        }
      },
      onTouchesUp: (event: GestureTouchEvent) => {
        const touch = followed(event);
        if (touch !== undefined) {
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
    onTap,
    onStrokeStart,
    onPaintOver,
    onStrokeEnd,
  ]);

  return { gesture: usePanGesture(config), pressed, painted };
}
