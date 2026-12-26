import { NO_MISTAKES } from "@miolos/play/play/mistakes";
import { renderHook } from "@testing-library/react-native";
import { Platform } from "react-native";
import type { AccessibilityActionEvent } from "react-native";

import { useBoardHaptics } from "../src/play/board-haptics";
import { useBoardTouch } from "../src/play/board-touch";
import { boardSide } from "../src/play/board-well";
import { cellAccess } from "../src/play/cell-access";
import { feel } from "../src/play/haptics";
import { squareGrid } from "../src/play/square-grid";
import { CANCEL, DOWN, MOVE, sendTouch, UP } from "./touch";

jest.mock("../src/play/haptics", () => ({
  feel: jest.fn(),
  setHaptics: jest.fn(),
}));

jest.setTimeout(60_000);

const PHONES = [
  { name: "390x844", well: { width: 358, height: 602.5 }, side: 358 },
  { name: "360x640", well: { width: 328, height: 398.5 }, side: 326.5 },
];

describe("cell arithmetic", () => {
  it.each(PHONES)(
    "T-MOB-S269 finds every cell from its box at $name",
    ({ side }) => {
      const grid = squareGrid(8, 3, side - 22);
      for (let index = 0; index < 64; index += 1) {
        const { left, top, right, bottom } = grid.boxOf(index);
        expect(right - left).toBeCloseTo(grid.cell);
        expect(grid.cellAt(left + 0.5, top + 0.5)).toBe(index);
        expect(grid.cellAt(right - 0.5, bottom - 0.5)).toBe(index);
      }
      expect(grid.boxOf(63).right).toBeCloseTo(side - 22);
    },
  );

  it("T-MOB-S269b finds nothing in a gap or off the board", () => {
    const { cell, cellAt } = squareGrid(8, 3, 336);
    expect(cellAt(cell + 1.5, 5)).toBeNull();
    expect(cellAt(5, cell + 1.5)).toBeNull();
    expect(cellAt(-1, 5)).toBeNull();
    expect(cellAt(5, 337)).toBeNull();
  });
});

describe("board side", () => {
  it.each(PHONES)(
    "T-MOB-S272 matches the site's at $name",
    ({ well, side }) => {
      expect(boardSide(well, 72)).toBe(side);
    },
  );

  it("T-MOB-S272b never goes under 280 or over 560", () => {
    expect(boardSide({ width: 328, height: 300 }, 72)).toBe(280);
    expect(boardSide({ width: 900, height: 1200 }, 72)).toBe(560);
  });
});

async function board(painting: boolean) {
  const log: string[] = [];
  const grid = squareGrid(4, 0, 40);
  const handlers = {
    onTap: (index: number) => log.push(`tap ${index}`),
    onStrokeStart: (index: number) => log.push(`start ${index}`),
    onPaintOver: (index: number) => log.push(`paint ${index}`),
    onStrokeEnd: (index: number) => log.push(`end ${index}`),
  };
  const { result } = await renderHook(() =>
    useBoardTouch({ cellAt: grid.cellAt, painting, ...handlers }),
  );
  const touch = (eventType: number, id: number, x: number, y: number) =>
    sendTouch(result.current.gesture, eventType, { id, x, y });
  return { log, touch, pressed: () => result.current.pressed };
}

describe("board touch", () => {
  it("T-MOB-S270 taps the cell it lifts from and presses it meanwhile", async () => {
    const { log, touch, pressed } = await board(false);
    await touch(DOWN, 0, 15, 5);
    expect(pressed()).toBe(1);
    await touch(UP, 0, 16, 6);
    expect(pressed()).toBeNull();
    expect(log).toEqual(["tap 1", "end 1"]);
  });

  it("T-MOB-S270b paints a stroke through the cells it crosses", async () => {
    const { log, touch } = await board(true);
    await touch(DOWN, 0, 5, 5);
    await touch(MOVE, 0, 15, 5);
    await touch(MOVE, 0, 17, 5);
    await touch(MOVE, 0, 25, 5);
    await touch(UP, 0, 25, 5);
    expect(log).toEqual(["start 0", "paint 1", "paint 2", "end 2"]);
  });

  it("T-MOB-S818 paints the cells a fast finger jumps on its way off the board", async () => {
    const { log, touch } = await board(true);
    await touch(DOWN, 0, 5, 5);
    await touch(MOVE, 0, 5, 45);
    expect(log).toEqual(["start 0", "paint 4", "paint 8", "paint 12"]);
  });

  it.each([
    [35, ["start 0", "paint 1", "paint 2", "paint 3", "end 3"]],
    [45, ["start 0", "paint 1", "paint 2", "paint 3"]],
  ])(
    "T-MOB-S819 paints up to where the finger lifts, at %i",
    async (x, strokes) => {
      const { log, touch } = await board(true);
      await touch(DOWN, 0, 5, 5);
      await touch(MOVE, 0, 25, 5);
      await touch(UP, 0, x, 5);
      expect(log).toEqual(strokes);
    },
  );

  it("T-MOB-S270c ignores a second finger until the first lifts", async () => {
    const { log, touch } = await board(true);
    await touch(DOWN, 0, 5, 5);
    await touch(MOVE, 0, 15, 5);
    await touch(DOWN, 1, 5, 35);
    await touch(MOVE, 1, 15, 35);
    await touch(UP, 1, 15, 35);
    expect(log).toEqual(["start 0", "paint 1"]);
    await touch(DOWN, 1, 5, 35);
    await touch(UP, 0, 15, 5);
    await touch(MOVE, 1, 25, 35);
    await touch(UP, 1, 25, 35);
    expect(log).toEqual(["start 0", "paint 1", "end 1"]);
    await touch(DOWN, 0, 5, 5);
    await touch(UP, 0, 5, 5);
    expect(log.slice(3)).toEqual(["tap 0", "end 0"]);
  });

  it("T-MOB-S270d a cancelled touch writes nothing and frees the board", async () => {
    const { log, touch, pressed } = await board(false);
    await touch(DOWN, 0, 5, 5);
    await touch(CANCEL, 0, 5, 5);
    expect(pressed()).toBeNull();
    expect(log).toEqual([]);
    await touch(DOWN, 1, 15, 5);
    await touch(UP, 1, 15, 5);
    expect(log).toEqual(["tap 1", "end 1"]);
  });
});

describe("cell access", () => {
  afterEach(() => {
    jest.restoreAllMocks();
  });

  const access = (os: "android" | "ios") => {
    jest.replaceProperty(Platform, "OS", os);
    const onActivate = jest.fn();
    const onAction = jest.fn();
    const props = cellAccess({
      label: "linha 1, coluna 1: vazia",
      actions: [{ name: "clear", label: "apagar" }],
      onActivate,
      onAction,
    });
    const act = (actionName: string) =>
      props.onAccessibilityAction?.({
        nativeEvent: { actionName },
      } as AccessibilityActionEvent);
    return { props, act, onActivate, onAction };
  };

  it("T-MOB-S271 Android's double tap arrives as the activate action alone", () => {
    const { props, act, onActivate, onAction } = access("android");
    expect(props).toMatchObject({
      accessible: true,
      accessibilityRole: "button",
      accessibilityLabel: "linha 1, coluna 1: vazia",
    });
    expect(props.accessibilityActions?.map(({ name }) => name)).toEqual([
      "activate",
      "clear",
    ]);
    expect(props).not.toHaveProperty("onAccessibilityTap");
    act("activate");
    act("clear");
    expect(onActivate).toHaveBeenCalledTimes(1);
    expect(onAction.mock.calls).toEqual([["clear"]]);
  });

  it("T-MOB-S271b iOS's double tap arrives as the accessibility tap alone", () => {
    const { props, onActivate } = access("ios");
    expect(props.accessibilityActions?.map(({ name }) => name)).toEqual([
      "clear",
    ]);
    props.onAccessibilityTap?.();
    expect(onActivate).toHaveBeenCalledTimes(1);
  });
});

describe("board haptics", () => {
  beforeEach(() => {
    jest.mocked(feel).mockClear();
  });

  it("T-MOB-S268d feels one thing per change: the win, a counted mistake, or a tick", async () => {
    const first: Parameters<typeof useBoardHaptics>[0] = {
      entries: [null],
      mistakes: NO_MISTAKES,
      status: "playing",
    };
    const { rerender } = await renderHook(useBoardHaptics, {
      initialProps: first,
    });
    expect(feel).not.toHaveBeenCalled();
    const second = { ...first, entries: [1] };
    await rerender(second);
    await rerender({ ...second });
    const third = {
      ...second,
      entries: [0],
      mistakes: { ...NO_MISTAKES, cells: [0] },
    };
    await rerender(third);
    await rerender({ ...third, entries: [1], status: "solved" });
    expect(jest.mocked(feel).mock.calls.flat()).toEqual([
      "tick",
      "wrong",
      "won",
    ]);
  });

  it("T-MOB-S634 a note alone ticks, and a digit that clears notes ticks once", async () => {
    const first: Parameters<typeof useBoardHaptics>[0] = {
      entries: [null],
      notes: [0],
      mistakes: NO_MISTAKES,
      status: "playing",
    };
    const { rerender } = await renderHook(useBoardHaptics, {
      initialProps: first,
    });
    const noted = { ...first, notes: [2] };
    await rerender(noted);
    expect(jest.mocked(feel).mock.calls).toEqual([["tick"]]);
    await rerender({ ...noted });
    await rerender({ ...noted, entries: [1], notes: [0] });
    expect(jest.mocked(feel).mock.calls).toEqual([["tick"], ["tick"]]);
  });
});
