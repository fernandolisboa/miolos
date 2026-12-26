import { generateBinairo } from "@miolos/games/binairo";
import { LEVEL_WEEKDAYS } from "@miolos/play/free-play/catalog";
import { binairoCellLabel } from "@miolos/play/binairo/cell-view";
import { messages } from "@miolos/play/i18n";
import { installPlatform } from "@miolos/play/platform";
import {
  settingsFrom,
  writeSettings,
  type Settings,
} from "@miolos/play/settings/settings";
import { fireEvent, render, screen } from "@testing-library/react-native";
import type { ReactNode } from "react";
import { StyleSheet, type ViewStyle } from "react-native";
import type { PanGesture } from "react-native-gesture-handler";

import { BinairoFreeScreen } from "../src/free-play/binairo-free-screen";
import { nativePlatform } from "../src/platform/native-platform";
import { feel } from "../src/play/haptics";
import { squareGrid } from "../src/play/square-grid";
import { BackLink } from "../src/ui/back-link";
import { Raised } from "../src/ui/raised";
import { DOWN, MOVE, sendTouch, UP } from "./touch";

let mockGesture: PanGesture;
jest.mock("react-native-gesture-handler", () => ({
  ...jest.requireActual<object>("react-native-gesture-handler"),
  GestureDetector: (props: { gesture: PanGesture; children: ReactNode }) => {
    mockGesture = props.gesture;
    return props.children;
  },
}));
jest.mock("@miolos/play/binairo/cell-view", () => {
  const actual = jest.requireActual<
    typeof import("@miolos/play/binairo/cell-view")
  >("@miolos/play/binairo/cell-view");
  return { ...actual, binairoCellLabel: jest.fn(actual.binairoCellLabel) };
});
jest.mock("../src/ui/back-link", () => {
  const actual = jest.requireActual<typeof import("../src/ui/back-link")>(
    "../src/ui/back-link",
  );
  return { ...actual, BackLink: jest.fn(actual.BackLink) };
});
jest.mock("../src/ui/raised", () => {
  const actual =
    jest.requireActual<typeof import("../src/ui/raised")>("../src/ui/raised");
  return { Raised: jest.fn(actual.Raised) };
});
jest.mock("../src/play/haptics", () => ({
  feel: jest.fn(),
  setHaptics: jest.fn(),
}));

jest.setTimeout(60_000);

installPlatform(nativePlatform);

const SEED = 479;
const puzzle = generateBinairo({ seed: SEED, weekday: LEVEL_WEEKDAYS.medio });
const empty = puzzle.givens.flatMap((given, i) => (given === null ? [i] : []));
const given = puzzle.givens.findIndex((value) => value !== null);
const play = messages.games.binairo.play;
const generate = jest.fn(generateBinairo);
const deps = { generate, pickSeed: () => SEED };

// The side the board has in a 358 by 602.5 well: card 358, grid 336.
const grid = squareGrid(8, 3, 336);

function touch(eventType: number, index: number) {
  const { left, top } = grid.boxOf(index);
  return sendTouch(mockGesture, eventType, { x: left + 5, y: top + 5 });
}

async function tap(index: number) {
  await touch(DOWN, index);
  await touch(UP, index);
}

const cell = (index: number) => screen.getByTestId(`cell-${index}`);
const styleOf = (index: number) =>
  StyleSheet.flatten(cell(index).props.style as ViewStyle) as Record<
    string,
    unknown
  >;
const label = (index: number) => cell(index).props.accessibilityLabel as string;
const shows = (index: number, value: 0 | 1 | null) =>
  binairoCellLabel(index, {
    given: null,
    value,
    invalid: label(index).includes("quebra"),
    wrong: label(index).includes("solução"),
  });
const expectValue = (index: number, value: 0 | 1 | null) => {
  expect(label(index)).toBe(shows(index, value));
};
const press = (name: string | RegExp) =>
  fireEvent.press(screen.getByLabelText(name));
const pressText = (text: string) => fireEvent.press(screen.getByText(text));
const brushed = (name: string) =>
  (
    screen.getByLabelText(name).props.accessibilityState as {
      checked: boolean;
    }
  ).checked;
const digit = (value: 0 | 1) =>
  press(value === 0 ? play.controls.zeroAria : play.controls.oneAria);
const filled = () => puzzle.givens.filter((value) => value !== null).length;

async function layout() {
  await fireEvent(screen.getByTestId("board-well"), "layout", {
    nativeEvent: { layout: { width: 358, height: 602.5 } },
  });
}

async function open(patch: Partial<Settings> = {}) {
  writeSettings({ ...settingsFrom(null), ...patch });
  await render(<BinairoFreeScreen deps={deps} />);
  await screen.findByText(play.progressShort(filled(), 64));
  await layout();
}

beforeEach(() => {
  jest.clearAllMocks();
});

describe("free Binairo", () => {
  it("T-MOB-S280 cycles a tapped cell and leaves a given alone", async () => {
    await open();
    const at = empty[0]!;
    await tap(at);
    expectValue(at, 1);
    expect(screen.getByTestId(`caret-${at}`)).toBeOnTheScreen();
    await tap(at);
    expectValue(at, 0);
    await tap(at);
    expectValue(at, null);

    const before = label(given);
    await tap(given);
    expect(label(given)).toBe(before);
    expect(screen.getByTestId(`caret-${given}`)).toBeOnTheScreen();
  });

  it("T-MOB-S280a paints with the brush, over a whole stroke", async () => {
    await open();
    const row = [0, 1, 2, 3, 4, 5, 6, 7].filter((i) => empty.includes(i));
    const [first, second] = [row[0]!, row[1]!];
    await digit(0);
    expect(brushed(play.controls.zeroAria)).toBe(true);
    await touch(DOWN, first);
    await touch(MOVE, given);
    await touch(MOVE, second);
    await touch(UP, second);
    expectValue(first, 0);
    expectValue(second, 0);
    expect(screen.getByTestId(`caret-${second}`)).toBeOnTheScreen();

    await tap(first);
    expectValue(first, null);
    await digit(0);
    expect(brushed(play.controls.zeroAria)).toBe(false);
  });

  it("T-MOB-S280b presses the cell under the finger", async () => {
    await open();
    const shift = () => styleOf(empty[0]!).transform;
    await touch(DOWN, empty[0]!);
    expect(shift()).toEqual([{ translateX: 1 }, { translateY: 1 }]);
    await touch(UP, empty[0]!);
    expect(shift()).toEqual([{ translateX: 0 }, { translateY: 0 }]);
  });

  it("T-MOB-S281 undoes, redoes and starts over", async () => {
    await open();
    const at = empty[0]!;
    await tap(at);
    await press(messages.play.undo);
    expectValue(at, null);
    expect(jest.mocked(feel).mock.calls).toEqual([["tick"], ["tick"]]);
    await press(messages.play.redo);
    expectValue(at, 1);
    await pressText(messages.play.reset.label);
    await fireEvent.press(
      screen.getAllByText(messages.play.reset.label).at(-1)!,
    );
    expectValue(at, null);
  });

  it("T-MOB-S281a spends three hints and then has none", async () => {
    await open();
    expect(feel).not.toHaveBeenCalled();
    for (let left = 3; left > 0; left -= 1) {
      await press(/^Usar dica/);
    }
    expect(jest.mocked(feel).mock.calls).toEqual([
      ["tick"],
      ["tick"],
      ["tick"],
    ]);
    expect(screen.getByLabelText("Dicas usadas")).toBeDisabled();
    expect(
      screen.getByText(play.progressShort(filled() + 3, 64)),
    ).toBeOnTheScreen();
  });

  it("T-MOB-S281b freezes at the third mistake, and marks the wrong cells", async () => {
    await open({ mistakeLimit: true });
    const ones = empty.filter((i) => puzzle.solution[i] === 1).slice(0, 4);
    await digit(0);
    for (const at of ones.slice(0, 3)) {
      await tap(at);
    }
    expect(
      screen.getAllByTestId("wrong-mark", { includeHiddenElements: true }),
    ).toHaveLength(3);
    expect(feel).toHaveBeenLastCalledWith("wrong");
    expect(
      screen.getByLabelText(messages.play.mistakes.frozen),
    ).toBeOnTheScreen();
    await tap(ones[3]!);
    expectValue(ones[3]!, null);
  });

  it("T-MOB-S282 re-renders only the cells a stroke changes", async () => {
    await open();
    const rendered = () =>
      new Set(jest.mocked(binairoCellLabel).mock.calls.map(([index]) => index));
    const row = empty.slice(0, 2);
    const [first, second] = [row[0]!, row[1]!];
    await digit(1);
    await tap(first);
    await tap(first);
    jest.mocked(binairoCellLabel).mockClear();

    await touch(DOWN, first);
    expect([...rendered()]).toEqual([first]);
    jest.mocked(binairoCellLabel).mockClear();

    const all = [...Array(64).keys()];
    const before = all.map(label);
    await touch(MOVE, second);
    // Painting two cells can also turn others in their lines violating, or back.
    const changed = all.filter(
      (at) => at === first || at === second || label(at) !== before[at],
    );
    expect([...rendered()].sort((a, b) => a - b)).toEqual(changed);
    expect(changed.length).toBeLessThan(10);
  });

  it("T-MOB-S282a leaves the frame's fixed parts alone from the second cell on", async () => {
    await open();
    await digit(1);
    await touch(DOWN, empty[0]!);
    await touch(MOVE, empty[1]!);
    jest.mocked(BackLink).mockClear();
    jest.mocked(Raised).mockClear();

    await touch(MOVE, empty[2]!);
    expectValue(empty[2]!, 1);
    expect(BackLink).not.toHaveBeenCalled();
    // Every button, chip and digit draws one too; this is the board's card.
    expect(Raised).toHaveBeenCalledTimes(1);
  });

  it("T-MOB-S283 plays through labels and actions, without a gesture", async () => {
    await open();
    const at = empty[0]!;
    const run = (actionName: string) =>
      fireEvent(cell(at), "accessibilityAction", {
        nativeEvent: { actionName },
      });
    expect(
      (cell(at).props.accessibilityActions as { name: string }[]).map(
        ({ name }) => name,
      ),
    ).toEqual(["0", "1", "erase"]);
    await run("0");
    expectValue(at, 0);
    await run("1");
    expectValue(at, 1);
    await run("erase");
    expectValue(at, null);
    await fireEvent(cell(at), "accessibilityTap");
    expectValue(at, 1);

    for (const [action, value] of [
      ["0", 0],
      ["1", 1],
      ["erase", null],
    ] as const) {
      await run(action);
      await run(action);
      expectValue(at, value);
    }

    expect(cell(given).props.accessibilityActions).toEqual([]);
    expect(cell(given)).toBeDisabled();
  });

  it("T-MOB-S284 glows on the solve, shows the card and deals again", async () => {
    await open();
    for (const value of [0, 1] as const) {
      await digit(value);
      for (const at of empty.filter((i) => puzzle.solution[i] === value)) {
        await tap(at);
      }
    }
    expect(feel).toHaveBeenLastCalledWith("won");
    expect(styleOf(0).animationName).toBeDefined();
    await screen.findByText(
      messages.freePlay.solved.stamp,
      {},
      { timeout: 5_000 },
    );
    expect(generate).toHaveBeenCalledTimes(1);
    await pressText(messages.freePlay.solved.again.binairo);
    await screen.findByText(play.progressShort(filled(), 64));
    expect(generate).toHaveBeenCalledTimes(2);
  });

  // One row, with only a given between them: a stroke paints what it crosses.
  const lastOnes = empty.filter((i) => puzzle.solution[i] === 1).slice(1, 4);
  const solveAllBut = async (left: readonly number[]) => {
    for (const value of [0, 1] as const) {
      await digit(value);
      for (const at of empty) {
        if (puzzle.solution[at] === value && !left.includes(at)) {
          await tap(at);
        }
      }
    }
  };
  const delays = () =>
    [...Array(64).keys()].map((at) => styleOf(at).animationDelay);
  const expectGlowFrom = (at: number) => {
    expect(delays().indexOf(0)).toBe(at);
    expect(delays().lastIndexOf(0)).toBe(at);
  };

  it("T-MOB-S284c glows from the last cell painted, and the lift does not restart it", async () => {
    await open();
    await solveAllBut(lastOnes);
    await touch(DOWN, lastOnes[0]!);
    await touch(MOVE, lastOnes[1]!);
    await touch(MOVE, lastOnes[2]!);

    expectGlowFrom(lastOnes[2]!);
    const painted = delays();
    await touch(UP, lastOnes[2]!);
    expect(delays()).toEqual(painted);
  });

  it("T-MOB-S284d glows from the tapped cell when a tap wins after a stroke", async () => {
    await open();
    await solveAllBut(lastOnes);
    await touch(DOWN, lastOnes[0]!);
    await touch(MOVE, lastOnes[1]!);
    await touch(UP, lastOnes[1]!);
    await tap(lastOnes[2]!);

    expectGlowFrom(lastOnes[2]!);
  });

  it("T-MOB-S284a shows the skeleton while generating and the error card after a failure", async () => {
    writeSettings(settingsFrom(null));
    let fail: (reason: Error) => void = () => undefined;
    const waiting = new Promise<never>((_resolve, reject) => {
      fail = reject;
    });
    const fails = jest.fn(() => waiting);
    await render(<BinairoFreeScreen deps={{ generate: fails }} />);
    await layout();
    expect(
      screen.getByText(messages.freePlay.generating, {
        includeHiddenElements: true,
      }),
    ).toBeOnTheScreen();
    fail(new Error("no worker"));
    await screen.findByText(messages.freePlay.error.title);
    await pressText(messages.freePlay.error.retry);
    await screen.findByText(messages.freePlay.error.title);
    expect(fails).toHaveBeenCalledTimes(2);
  });

  it("T-MOB-S284b asks for the level the player picks", async () => {
    await open();
    await press(messages.freePlay.level.aria(messages.freePlay.level.dificil));
    await screen.findByLabelText(
      messages.freePlay.level.aria(messages.freePlay.level.dificil),
    );
    await screen.findByLabelText(/^Usar dica — 3/);
    expect(generate).toHaveBeenLastCalledWith({
      seed: SEED,
      weekday: LEVEL_WEEKDAYS.dificil,
    });
  });
});
