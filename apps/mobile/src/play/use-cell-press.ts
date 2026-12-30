import type { Point } from "@miolos/play/play/point";
import { use, useEffect, useMemo, useRef, useState } from "react";
import {
  useManualGesture,
  type GestureTouchEvent,
  type ManualGesture,
} from "react-native-gesture-handler";

import { ScrollGrabs } from "../ui/desk";

const HOLD_MS = 350;
const SLOP = 10;

interface Press {
  readonly finger: number;
  readonly index: number | null;
  readonly at: Point;
  readonly grabs: number;
  spent: boolean;
  timer?: ReturnType<typeof setTimeout>;
}

export function useCellPress({
  testID,
  cellAt,
  onTap,
  onHold,
  slop = SLOP,
}: {
  readonly testID?: string;
  readonly cellAt: (x: number, y: number) => number | null;
  readonly onTap: (index: number) => void;
  readonly onHold?: (index: number) => void;
  readonly slop?: number;
}): { readonly gesture: ManualGesture; readonly held: number | null } {
  const grabs = use(ScrollGrabs);
  const active = useRef<Press | null>(null);
  const [held, setHeld] = useState<number | null>(null);

  useEffect(
    () => () => {
      clearTimeout(active.current?.timer);
    },
    [],
  );

  // Not a tap: on Android the lift that ends a tap never reaches a scroll view that
  // the finger moved, and one left past its edge redraws without end.
  const config = useMemo(() => {
    const spend = (press: Press) => {
      clearTimeout(press.timer);
      press.spent = true;
      setHeld(null);
    };
    const release = () => {
      clearTimeout(active.current?.timer);
      active.current = null;
      setHeld(null);
    };
    const scrolled = (press: Press) => press.grabs !== grabs.current;
    const followed = ({ changedTouches }: GestureTouchEvent) =>
      changedTouches.find(({ id }) => id === active.current?.finger);

    return {
      ...(testID === undefined ? {} : { testID }),
      disableReanimated: true,
      onTouchesDown: ({ changedTouches: [touch] }: GestureTouchEvent) => {
        if (active.current !== null || touch === undefined) {
          return;
        }
        const index = cellAt(touch.x, touch.y);
        const press: Press = {
          finger: touch.id,
          index,
          at: { x: touch.absoluteX, y: touch.absoluteY },
          grabs: grabs.current,
          spent: index === null,
        };
        active.current = press;
        if (index === null) {
          return;
        }
        setHeld(index);
        if (onHold !== undefined) {
          press.timer = setTimeout(() => {
            spend(press);
            if (!scrolled(press)) {
              onHold(index);
            }
          }, HOLD_MS);
        }
      },
      onTouchesMove: (event: GestureTouchEvent) => {
        const press = active.current;
        const touch = followed(event);
        if (press === null || press.spent || touch === undefined) {
          return;
        }
        const { x, y } = press.at;
        if (Math.hypot(touch.absoluteX - x, touch.absoluteY - y) > slop) {
          spend(press);
        }
      },
      onTouchesUp: (event: GestureTouchEvent) => {
        const press = active.current;
        if (press === null || followed(event) === undefined) {
          return;
        }
        release();
        if (press.index !== null && !press.spent && !scrolled(press)) {
          onTap(press.index);
        }
      },
      onTouchesCancel: release,
    };
  }, [testID, cellAt, onTap, onHold, slop, grabs]);

  return { gesture: useManualGesture(config), held };
}
