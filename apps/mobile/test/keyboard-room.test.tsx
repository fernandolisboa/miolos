import { act, renderHook } from "@testing-library/react-native";
import {
  Keyboard,
  Platform,
  TextInput,
  type HostInstance,
  type KeyboardEvent,
  type ScrollViewInstance,
} from "react-native";

import { useKeyboardRoom } from "../src/ui/keyboard-room";

afterEach(() => {
  jest.restoreAllMocks();
});

const KEYBOARD = {
  endCoordinates: { screenX: 0, screenY: 400, width: 360, height: 240 },
} as KeyboardEvent;

async function openKeyboard(
  os: "android" | "ios",
  fieldAt: number,
  mine = true,
) {
  jest.replaceProperty(Platform, "OS", os);
  const listeners: Record<string, (event: KeyboardEvent) => void> = {};
  jest.spyOn(Keyboard, "addListener").mockImplementation((name, listener) => {
    listeners[name] = listener;
    return { remove: () => undefined };
  });
  const field = {
    measureInWindow: (told: (...at: number[]) => void) => {
      told(0, fieldAt, 300, 44);
    },
  } as unknown as HostInstance;
  jest.spyOn(TextInput.State, "currentlyFocusedInput").mockReturnValue(field);
  const scrollTo = jest.fn();
  const { result } = await renderHook(() => useKeyboardRoom());
  result.current.scroll.current = {
    contains: () => mine,
    scrollResponderScrollNativeHandleToKeyboard: scrollTo,
  } as unknown as ScrollViewInstance;
  await act(() => {
    listeners.keyboardDidShow?.(KEYBOARD);
  });
  const { room } = result.current;
  await act(() => {
    listeners.keyboardDidHide?.(KEYBOARD);
  });
  return { room, after: result.current.room, scrolls: scrollTo.mock.calls };
}

it.each([
  ["a field it covers", 380, true, 1],
  ["a field above it", 300, true, 0],
  ["another page's field", 380, false, 0],
] as const)(
  "T-MOB-S1832 on Android the page takes the keyboard's room, and scrolls for %s only when it must",
  async (_name, at, mine, scrolls) => {
    const seen = await openKeyboard("android", at, mine);
    expect(seen.room).toBe(240);
    expect(seen.after).toBe(0);
    expect(seen.scrolls).toHaveLength(scrolls);
  },
);

it("T-MOB-S1832a leaves it to iOS", async () => {
  const seen = await openKeyboard("ios", 380);
  expect(seen).toEqual({ room: 0, after: 0, scrolls: [] });
});
