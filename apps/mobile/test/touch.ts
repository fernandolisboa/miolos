import { act } from "@testing-library/react-native";
import type { ManualGesture, PanGesture } from "react-native-gesture-handler";

export const DOWN = 1;
export const MOVE = 2;
export const UP = 3;
export const CANCEL = 4;

export function sendTouch(
  gesture: ManualGesture | PanGesture,
  eventType: number,
  {
    id = 0,
    x,
    y,
    absoluteX = x,
    absoluteY = y,
  }: {
    id?: number;
    x: number;
    y: number;
    absoluteX?: number;
    absoluteY?: number;
  },
) {
  const at = { id, x, y, absoluteX, absoluteY };
  return act(() => {
    gesture.detectorCallbacks.jsEventHandler?.({
      nativeEvent: {
        handlerTag: gesture.handlerTag,
        eventType,
        changedTouches: [at],
        allTouches: [at],
        numberOfTouches: 1,
        state: 2,
        pointerType: 0,
      },
    } as never);
  });
}
