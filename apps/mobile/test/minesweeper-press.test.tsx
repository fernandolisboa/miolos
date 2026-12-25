import { act, renderHook } from "@testing-library/react-native";
import type { ReactNode } from "react";
import type { TapGestureConfig } from "react-native-gesture-handler";

import { useCellPress } from "../src/minesweeper/use-cell-press";
import { squareGrid } from "../src/play/square-grid";
import { ScrollGrabs } from "../src/ui/desk";
import { CANCEL, DOWN, MOVE, sendTouch, UP } from "./touch";

// The library turns Reanimated off by itself under Jest, so the ask is read here.
let mockAsked: TapGestureConfig[] = [];
jest.mock("react-native-gesture-handler", () => {
  const actual = jest.requireActual<
    typeof import("react-native-gesture-handler")
  >("react-native-gesture-handler");
  return {
    ...actual,
    useTapGesture: (config: TapGestureConfig) => {
      mockAsked.push({ ...config });
      return actual.useTapGesture(config);
    },
  };
});

const { cellAt } = squareGrid(4, 0, 160);

async function board() {
  const log: string[] = [];
  const grabs = { current: 0 };
  const onTap = (index: number) => log.push(`tap ${index}`);
  const onHold = (index: number) => log.push(`hold ${index}`);
  const { result, rerender, unmount } = await renderHook(
    () => useCellPress({ cellAt, onTap, onHold }),
    {
      wrapper: ({ children }: { children: ReactNode }) => (
        <ScrollGrabs value={grabs}>{children}</ScrollGrabs>
      ),
    },
  );
  return {
    log,
    rerender,
    unmount,
    grab: () => {
      grabs.current += 1;
    },
    touch: (eventType: number, x: number, y = 20, id = 0) =>
      sendTouch(result.current.gesture, eventType, { id, x, y }),
    held: () => result.current.held,
    gesture: () => result.current.gesture,
  };
}

const wait = (ms: number) => act(() => jest.advanceTimersByTime(ms));

beforeEach(() => {
  jest.useFakeTimers();
  mockAsked = [];
});
afterEach(() => {
  jest.useRealTimers();
});

describe("cell press", () => {
  it("T-MOB-S985 a tap sinks its cell and opens it on the lift", async () => {
    const { log, touch, held } = await board();
    await touch(DOWN, 60);
    expect(held()).toBe(1);
    expect(log).toEqual([]);
    await wait(349);
    await touch(UP, 60);
    expect(held()).toBeNull();
    expect(log).toEqual(["tap 1"]);
    await wait(1000);
    expect(log).toEqual(["tap 1"]);
  });

  it("T-MOB-S986 350 ms marks the cell, and the lift after it does nothing", async () => {
    const { log, touch, held } = await board();
    await touch(DOWN, 60);
    await wait(350);
    expect(log).toEqual(["hold 1"]);
    expect(held()).toBeNull();
    await touch(UP, 60);
    expect(log).toEqual(["hold 1"]);
    await touch(DOWN, 20);
    await touch(UP, 20);
    expect(log).toEqual(["hold 1", "tap 0"]);
  });

  it("T-MOB-S987 a finger that rolls onto the next cell taps the one it pressed", async () => {
    const { log, touch } = await board();
    await touch(DOWN, 39);
    await touch(MOVE, 49);
    await touch(UP, 49);
    expect(log).toEqual(["tap 0"]);
  });

  it.each([
    ["across", 30.5, 20],
    ["down", 20, 30.5],
  ])(
    "T-MOB-S988 past 10 dp %s nothing happens, on the lift or after 350 ms",
    async (_way, x, y) => {
      const { log, touch, held } = await board();
      await touch(DOWN, 20, 20);
      await touch(MOVE, x, y);
      expect(held()).toBeNull();
      await touch(MOVE, 20, 20);
      await wait(400);
      await touch(UP, 20, 20);
      expect(log).toEqual([]);
    },
  );

  it("T-MOB-S1026 measures the finger on the screen, as the board can move under it", async () => {
    const { log, gesture, held } = await board();
    const at = (eventType: number, x: number, absoluteX: number) =>
      sendTouch(gesture(), eventType, { x, y: 20, absoluteX });
    await at(DOWN, 20, 200);
    await at(MOVE, 60, 200);
    expect(held()).toBe(0);
    await at(UP, 60, 200);
    expect(log).toEqual(["tap 0"]);
    await at(DOWN, 20, 200);
    await at(MOVE, 20, 211);
    expect(held()).toBeNull();
    await at(UP, 20, 211);
    expect(log).toEqual(["tap 0"]);
  });

  it("T-MOB-S989 a slow drag marks at 350 ms, and scrolling after that keeps the mark", async () => {
    const { log, touch, grab } = await board();
    await touch(DOWN, 20);
    await touch(MOVE, 29);
    await wait(350);
    await touch(MOVE, 90);
    grab();
    await touch(UP, 90);
    expect(log).toEqual(["hold 0"]);
  });

  it("T-MOB-S990 follows the first finger alone, whichever lifts first", async () => {
    const { log, touch, held } = await board();
    await touch(DOWN, 20);
    await touch(DOWN, 100, 100, 1);
    expect(held()).toBe(0);
    await touch(MOVE, 150, 150, 1);
    await touch(UP, 150, 150, 1);
    expect(held()).toBe(0);
    expect(log).toEqual([]);
    await wait(350);
    expect(log).toEqual(["hold 0"]);
    await touch(UP, 20);

    await touch(DOWN, 60);
    await touch(DOWN, 100, 100, 1);
    await touch(UP, 60);
    await touch(UP, 100, 100, 1);
    expect(log).toEqual(["hold 0", "tap 1"]);
    await touch(DOWN, 20);
    await touch(UP, 20);
    expect(log).toEqual(["hold 0", "tap 1", "tap 0"]);
  });

  it("T-MOB-S991 a scroll view that takes the touch stops the tap and the hold", async () => {
    const { log, touch, grab, held } = await board();
    await touch(DOWN, 20);
    grab();
    await touch(UP, 20);
    await touch(DOWN, 60);
    grab();
    await wait(350);
    expect(held()).toBeNull();
    await touch(UP, 60);
    expect(log).toEqual([]);
    await touch(DOWN, 60);
    await touch(UP, 60);
    expect(log).toEqual(["tap 1"]);
  });

  it("T-MOB-S992 a cancelled touch does nothing and frees the board", async () => {
    const { log, touch, held } = await board();
    await touch(DOWN, 20);
    await touch(CANCEL, 20);
    expect(held()).toBeNull();
    await wait(400);
    expect(log).toEqual([]);
    await touch(DOWN, 60, 20, 5);
    await touch(UP, 60, 20, 5);
    expect(log).toEqual(["tap 1"]);
  });

  it("T-MOB-S993 a touch off the board does nothing, and leaving stops the timer", async () => {
    const { log, touch, held, unmount } = await board();
    await touch(DOWN, 500);
    expect(held()).toBeNull();
    await wait(400);
    await touch(UP, 20);
    expect(log).toEqual([]);
    await touch(DOWN, 20);
    await unmount();
    jest.advanceTimersByTime(400);
    expect(log).toEqual([]);
  });

  it("T-MOB-S994 keeps one gesture config while its inputs hold", async () => {
    const { gesture, rerender, touch } = await board();
    const before = gesture().config;
    await touch(DOWN, 20);
    await touch(UP, 20);
    await rerender({});
    expect(gesture().config).toBe(before);
    // A finger may leave the board, and a second one may lift, before 350 ms.
    expect(before).toMatchObject({
      maxDurationMs: 60_000,
      maxDelayMs: 700,
      shouldCancelWhenOutside: false,
    });
    expect(before).not.toHaveProperty("maxDist");
    expect(mockAsked[0]).toHaveProperty("disableReanimated", true);
  });
});
