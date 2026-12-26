import type { DayResponse } from "@miolos/core";
import { act, render, screen } from "@testing-library/react-native";
import * as Router from "expo-router";
import Storage from "expo-sqlite/kv-store";
import type { ComponentType } from "react";
import {
  AccessibilityInfo,
  StyleSheet,
  useColorScheme,
  type ViewStyle,
} from "react-native";

import { fakeApi, never, reply, type Route } from "./api";
import { install, launch } from "./launch";

const mockRouter = Router;
const mockFeel = jest.fn();

export const felt = mockFeel;
export const hidden = { includeHiddenElements: true };
export const wait = (ms = 0) => act(() => jest.advanceTimersByTimeAsync(ms));
export const flat = (view: { props: Record<string, unknown> }) =>
  (StyleSheet.flatten(view.props.style as ViewStyle) ?? {}) as Record<
    string,
    unknown
  >;
export const answers =
  (body: unknown): Route =>
  () =>
    reply(200, body);

export const inks = () =>
  screen.container
    .queryAll(({ type }) => type === "Text")
    .map((text) => {
      const { color, fontSize } = flat(text);
      return [
        text.children.filter((part) => typeof part === "string").join(""),
        color,
        fontSize,
      ];
    });

interface Opening {
  readonly page: () => ComponentType;
  readonly routes: Record<string, Route>;
  readonly stored?: DayResponse;
  readonly theme?: "light" | "dark";
  readonly before?: (app: ReturnType<typeof launch>) => void;
}

export async function open({
  page,
  routes,
  stored,
  theme = "light",
  before,
}: Opening) {
  const api = fakeApi({ "/streak": never, "/hints": never, ...routes });
  await install();
  if (stored !== undefined) {
    Storage.setItemSync("miolos:day", JSON.stringify(stored));
  }
  const show = async () => {
    const app = launch();
    before?.(app);
    jest.doMock("expo-router", () => mockRouter);
    jest.doMock("../src/play/haptics", () => ({
      feel: mockFeel,
      setHaptics: jest.fn(),
    }));
    // Fresh modules bring fresh React Native ones, so these come after the launch.
    jest.mocked(useColorScheme).mockReturnValue(theme);
    const said = jest.spyOn(AccessibilityInfo, "announceForAccessibility");
    said.mockClear();
    const { GestureHandlerRootView } = jest.requireActual<
      typeof import("react-native-gesture-handler")
    >("react-native-gesture-handler");
    const Screen = page();
    const rooted = () => (
      <GestureHandlerRootView>
        <Screen />
      </GestureHandlerRootView>
    );
    const view = await render(rooted());
    await wait();
    return {
      app,
      said: () => said.mock.calls.map(([text]) => text),
      redraw: () => view.rerender(rooted()),
      close: () => view.unmount(),
    };
  };
  const shown = await show();
  const refreshDay = async (day: DayResponse) => {
    api.routes["/day"] = answers(day);
    await act(() => {
      shown.app.refreshServerDay();
    });
    await wait();
  };
  return { api, ...shown, refreshDay, reopen: show };
}
