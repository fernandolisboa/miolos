import { useEffect, useRef, useState } from "react";
import {
  Keyboard,
  Platform,
  TextInput,
  type KeyboardMetrics,
  type ScrollViewInstance,
} from "react-native";

const ROOM_UNDER_FIELD = 96;

// Drawn edge to edge, an Android window does not shrink for the keyboard. Every page
// in the stack hears it, so only the one that holds the field scrolls.
export function useKeyboardRoom() {
  const scroll = useRef<ScrollViewInstance>(null);
  const [keyboard, setKeyboard] = useState<KeyboardMetrics | null>(null);

  useEffect(() => {
    if (Platform.OS !== "android") {
      return;
    }
    const subscriptions = [
      Keyboard.addListener("keyboardDidShow", ({ endCoordinates }) => {
        setKeyboard(endCoordinates);
      }),
      Keyboard.addListener("keyboardDidHide", () => {
        setKeyboard(null);
      }),
    ];
    return () => {
      for (const subscription of subscriptions) {
        subscription.remove();
      }
    };
  }, []);

  useEffect(() => {
    const field = TextInput.State.currentlyFocusedInput();
    if (keyboard === null || !field || !scroll.current?.contains(field)) {
      return;
    }
    field.measureInWindow((_x, y, _width, height) => {
      if (y + height > keyboard.screenY) {
        scroll.current?.scrollResponderScrollNativeHandleToKeyboard(
          field,
          ROOM_UNDER_FIELD,
          true,
        );
      }
    });
  }, [keyboard]);

  return { scroll, room: keyboard?.height ?? 0 };
}
