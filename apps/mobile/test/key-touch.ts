import type { ManualGesture } from "react-native-gesture-handler";
import { getByGestureTestId } from "react-native-gesture-handler/jest-utils";

import { DOWN, sendTouch, UP } from "./touch";

export async function touchKey(id: string, ...events: number[]) {
  const gesture = getByGestureTestId(`key-${id}`);
  if (!("detectorCallbacks" in gesture)) {
    throw new Error(`key-${id} is not a hook gesture`);
  }
  for (const event of events) {
    await sendTouch(gesture as ManualGesture, event, { x: 10, y: 10 });
  }
}

export async function typeKeys(letters: readonly string[]) {
  for (const letter of letters) {
    await touchKey(letter, DOWN, UP);
  }
}
