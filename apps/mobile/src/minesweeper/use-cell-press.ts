import type { Point } from "@miolos/play/play/point";
import { use, useEffect, useMemo, useRef, useState } from "react";
import {
  useTapGesture,
  type GestureTouchEvent,
  type TapGesture,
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
  cellAt,
  onTap,
  onHold,
}: {
  readonly cellAt: (x: number, y: number) => number | null;
  readonly onTap: (index: number) => void;
  readonly onHold: (index: number) => void;
}): { readonly gesture: TapGesture; readonly held: number | null } {
  const grabs = use(ScrollGrabs);
  const active = useRef<Press | null>(null);
  const [held, setHeld] = useState<number | null>(null);

  useEffect(
    () => () => {
      clearTimeout(active.current?.timer);
    },
    [],
  );

  // One config for as long as its inputs hold: each new one crosses to native.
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
    // Android's scroll view takes a touch without failing the tap.
    const scrolled = (press: Press) => press.grabs !== grabs.current;
    const followed = ({ changedTouches }: GestureTouchEvent) =>
      changedTouches.find(({ id }) => id === active.current?.finger);

    return {
      disableReanimated: true,
      maxDuration: 60_000,
      shouldCancelWhenOutside: false,
      // On iOS a second finger's lift fails the tap this long after it.
      maxDelay: 2 * HOLD_MS,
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
        press.timer = setTimeout(() => {
          spend(press);
          if (!scrolled(press)) {
            onHold(index);
          }
        }, HOLD_MS);
      },
      onTouchesMove: (event: GestureTouchEvent) => {
        const press = active.current;
        const touch = followed(event);
        if (press === null || press.spent || touch === undefined) {
          return;
        }
        const { x, y } = press.at;
        if (Math.hypot(touch.absoluteX - x, touch.absoluteY - y) > SLOP) {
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
  }, [cellAt, onTap, onHold, grabs]);

  return { gesture: useTapGesture(config), held };
}
