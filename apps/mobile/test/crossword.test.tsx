import { projectCrossword } from "@miolos/core";
import { generateCrossword } from "@miolos/games/crossword";
import { crosswordCellLabel } from "@miolos/play/crossword/cell-view";
import type { CrosswordPlayState } from "@miolos/play/crossword/state";
import { FREE_PLAY_DATE } from "@miolos/play/free-play/catalog";
import type { FreeCrosswordPuzzle } from "@miolos/play/free-play/use-free-crossword";
import { useFreeCrosswordBoard } from "@miolos/play/free-play/use-free-crossword-board";
import { messages } from "@miolos/play/i18n";
import { installPlatform } from "@miolos/play/platform";
import { settingsFrom, writeSettings } from "@miolos/play/settings/settings";
import { dark, light } from "@miolos/ui/tokens";
import {
  fireEvent,
  render,
  screen,
  within,
} from "@testing-library/react-native";
import {
  AccessibilityInfo,
  StyleSheet,
  type TextStyle,
  useColorScheme,
  type ViewStyle,
} from "react-native";
import {
  GestureHandlerRootView,
  type ManualGesture,
} from "react-native-gesture-handler";
import { getByGestureTestId } from "react-native-gesture-handler/jest-utils";

import { CrosswordView } from "../src/crossword/crossword-view";
import { crosswordLayout } from "../src/crossword/layout";
import { nativePlatform } from "../src/platform/native-platform";
import { boardSide } from "../src/play/board-well";
import { cellAccess } from "../src/play/cell-access";
import { Desk } from "../src/ui/desk";
import { touchKey, typeKeys } from "./key-touch";
import { CANCEL, DOWN, MOVE, sendTouch, UP } from "./touch";
import { label, styleOf, tap } from "./sudoku-helpers";

jest.mock("@miolos/play/crossword/cell-view", () => {
  const actual = jest.requireActual<
    typeof import("@miolos/play/crossword/cell-view")
  >("@miolos/play/crossword/cell-view");
  return {
    ...actual,
    crosswordCellLabel: jest.fn(actual.crosswordCellLabel),
  };
});
jest.mock("../src/play/cell-access", () => {
  const actual = jest.requireActual<typeof import("../src/play/cell-access")>(
    "../src/play/cell-access",
  );
  return { cellAccess: jest.fn(actual.cellAccess) };
});

jest.setTimeout(60_000);

installPlatform(nativePlatform);

const copy = messages.games.crossword.play;

function puzzleOf(size: 5 | 7): FreeCrosswordPuzzle {
  const made = generateCrossword(486, size);
  return { seed: made.seed, daily: projectCrossword(FREE_PLAY_DATE, made) };
}

const puzzles = { 5: puzzleOf(5), 7: puzzleOf(7) };

let state: CrosswordPlayState;

function Play({ size }: { readonly size: 5 | 7 }) {
  const board = useFreeCrosswordBoard(puzzles[size]);
  state = board.state;
  return (
    <Desk>
      <CrosswordView board={board} glowing={false} />
    </Desk>
  );
}

const keyTransform = (id: string) =>
  (
    StyleSheet.flatten(
      within(screen.getByTestId(`keyface-${id}`)).getByTestId("raised-face")
        .props.style as ViewStyle,
    ) as ViewStyle
  ).transform;

const layout = (width = 358, height = 602) =>
  fireEvent(screen.getByTestId("board-well"), "layout", {
    nativeEvent: { layout: { width, height } },
  });

async function open(size: 5 | 7 = 5) {
  writeSettings(settingsFrom(null));
  await render(<Play size={size} />, { wrapper: GestureHandlerRootView });
  await layout();
}

const type = (letters: string) => typeKeys([...letters]);
const erase = () => typeKeys(["erase"]);
const name = (index: number, value: string | null, size = 5) =>
  crosswordCellLabel(index, size, { blocked: false, value, wrong: false });
const fontSize = (index: number, text: string) =>
  (
    StyleSheet.flatten(
      within(screen.getByTestId(`face-${index}`)).getByText(text).props
        .style as TextStyle,
    ) as TextStyle
  ).fontSize;
const said = jest.spyOn(AccessibilityInfo, "announceForAccessibility");

beforeEach(() => {
  jest.clearAllMocks();
});

describe("the native Cruzadinha", () => {
  it("T-MOB-S800 fills the selected cell, tints the entry and marks a hint", async () => {
    await open();
    await tap(0);
    expect(styleOf("face-0")).toMatchObject({
      backgroundColor: light.accentCrossword,
      borderColor: light.accentCrossword,
    });
    const tints = (index: number) =>
      screen
        .getByTestId(`face-${index}`)
        .children.map((child) =>
          typeof child === "string"
            ? undefined
            : (StyleSheet.flatten(child.props.style as TextStyle) as {
                backgroundColor?: string;
              }),
        )
        .map((style) => style?.backgroundColor)
        .filter(Boolean);
    expect(tints(1)).toEqual([`${light.accentCrossword}1F`]);
    expect(tints(5)).toEqual([]);
  });

  it.each([
    [5, 358, 32],
    [5, 218, 19.62],
    [7, 358, 22.912],
  ] as const)(
    "T-MOB-S801 sizes a %ix board's letter from a %i card",
    async (size, width, letter) => {
      await open(size);
      await layout(width);
      await tap(0);
      await type("q");
      expect(fontSize(0, "q")).toBeCloseTo(letter, 1);
    },
  );

  it.each([
    [5, { width: 328, height: 100 }, 196],
    [7, { width: 328, height: 100 }, 227.36],
    [5, { width: 358, height: 500 }, 358],
  ] as const)(
    "T-MOB-S801a a %ix board's card in %o is as the site's",
    (size, well, side) => {
      expect(boardSide(well, 0, crosswordLayout(size).fit)).toBeCloseTo(side);
    },
  );

  it("T-MOB-S802 selects on a tap and turns on a second one", async () => {
    await open();
    await tap(0);
    expect([state.selected, state.direction]).toEqual([0, "across"]);
    await tap(0);
    expect([state.selected, state.direction]).toEqual([0, "down"]);
    expect(screen.getByText(/^1 vertical · /)).toBeOnTheScreen();
  });

  it("T-MOB-S803 a block is named and is no button", async () => {
    await open();
    const block = screen.getByTestId("cell-3");
    expect(block.props.accessibilityLabel).toBe(copy.blockAria);
    expect(block.props.accessibilityRole).toBeUndefined();
    await fireEvent.press(block);
    expect(state.selected).toBeNull();
  });

  it("T-MOB-S804 types into the first white cell when none is selected", async () => {
    await open();
    await type("un");
    expect(label(0)).toBe(name(0, "u"));
    expect(label(1)).toBe(name(1, "n"));
    expect(state.selected).toBe(2);
  });

  it("T-MOB-S805 erases the letter, then steps back", async () => {
    await open();
    await type("un");
    await erase();
    expect(label(1)).toBe(name(1, null));
    expect(label(0)).toBe(name(0, "u"));
    await erase();
    expect(label(0)).toBe(name(0, null));
  });

  it("T-MOB-S806 a touch that fails writes nothing", async () => {
    await open();
    await touchKey("u", DOWN, CANCEL);
    expect(state.entries.every((entry) => entry === null)).toBe(true);
    expect(keyTransform("u")).toEqual([{ translateX: 0 }, { translateY: 0 }]);
  });

  it("T-MOB-S816 a tap during which the page was grabbed writes nothing", async () => {
    await open();
    await touchKey("u", DOWN);
    await fireEvent(screen.getByTestId("desk"), "scrollBeginDrag");
    await touchKey("u", UP);
    expect(state.entries.every((entry) => entry === null)).toBe(true);
    await type("n");
    expect(state.entries[0]).toBe("n");
  });

  it("T-MOB-S1640 only watches the finger, so a drag from a key scrolls like any other", async () => {
    await open();
    expect(getByGestureTestId("key-u")).toMatchObject({
      type: "ManualGestureHandler",
    });
  });

  it("T-MOB-S1641 two keys held at once both write", async () => {
    await open();
    await touchKey("u", DOWN);
    await touchKey("n", DOWN);
    await touchKey("u", UP);
    await touchKey("n", UP);
    expect(state.entries.filter((entry) => entry !== null)).toHaveLength(2);
  });

  it("T-MOB-S1642 a finger that moves more than 20 dp writes nothing", async () => {
    await open();
    const gesture = getByGestureTestId("key-u") as ManualGesture;
    await sendTouch(gesture, DOWN, { x: 10, y: 10 });
    await sendTouch(gesture, MOVE, { x: 10, y: 29 });
    expect(keyTransform("u")).toEqual([{ translateX: 1 }, { translateY: 1 }]);
    await sendTouch(gesture, MOVE, { x: 10, y: 31 });
    expect(keyTransform("u")).toEqual([{ translateX: 0 }, { translateY: 0 }]);
    await sendTouch(gesture, UP, { x: 10, y: 10 });
    expect(state.entries.every((entry) => entry === null)).toBe(true);
  });

  it("T-MOB-S807 sinks a key while it is held, and takes a reader's double tap", async () => {
    await open();
    await touchKey("u", DOWN);
    expect(keyTransform("u")).toEqual([{ translateX: 1 }, { translateY: 1 }]);
    await fireEvent(
      screen.getByLabelText(copy.keyboard.letterAria("n")),
      "accessibilityTap",
    );
    expect(state.entries[0]).toBe("n");
  });

  it("T-MOB-S808 lists the clues, and a choice selects its entry and folds them", async () => {
    await open();
    const toggle = () => screen.getByTestId("clues-toggle");
    expect(screen.queryByTestId("clue-list")).toBeNull();
    await fireEvent.press(toggle());
    expect(toggle().props.accessibilityState).toMatchObject({
      expanded: true,
    });
    expect(screen.getByText("1 · Junta, liga")).toBeOnTheScreen();
    await fireEvent.press(screen.getByTestId("clue-down-2"));
    expect(screen.queryByTestId("clue-list")).toBeNull();
    expect([state.selected, state.direction]).toEqual([1, "down"]);
    expect(
      screen.getByText("2 vertical · Como alguém se chama"),
    ).toBeOnTheScreen();
    await fireEvent.press(toggle());
    expect(
      screen.getByTestId("clue-down-2").props.accessibilityState,
    ).toMatchObject({ selected: true });
  });

  it("T-MOB-S809 tells a reader where the caret went, and the new clue", async () => {
    await open();
    expect(said).not.toHaveBeenCalled();
    await tap(0);
    expect(said.mock.lastCall).toEqual([
      `${name(0, null)}. 1 horizontal · Eu ___ as duas pontas`,
    ]);
    await type("u");
    expect(said.mock.lastCall).toEqual([name(1, null)]);
    await tap(1);
    expect(said.mock.lastCall).toEqual([
      `${name(1, null)}. 2 vertical · Como alguém se chama`,
    ]);
    await type("n");
    await erase();
    expect(said.mock.lastCall).toEqual([name(1, null)]);
  });

  it("T-MOB-S817 tells a reader of an erased letter, and of a wrong one", async () => {
    writeSettings({
      ...settingsFrom(null),
      games: {
        ...settingsFrom(null).games,
        crossword: { ...settingsFrom(null).games.crossword, showErrors: true },
      },
    });
    await render(<Play size={5} />, { wrapper: GestureHandlerRootView });
    await layout();
    await type("q");
    await tap(0);
    expect(said.mock.lastCall).toEqual([
      expect.stringContaining(messages.play.wrongCell(name(0, "q"))),
    ]);
    await erase();
    expect(said.mock.lastCall).toEqual([name(0, null)]);
  });

  it("T-MOB-S810 a keystroke redraws the cells it changes and no key", async () => {
    await open();
    await tap(0);
    jest.mocked(crosswordCellLabel).mockClear();
    jest.mocked(cellAccess).mockClear();
    await type("u");
    expect(
      [
        ...new Set(
          jest.mocked(crosswordCellLabel).mock.calls.map(([index]) => index),
        ),
      ].sort((a, b) => a - b),
    ).toEqual([0, 1]);
    expect(cellAccess).not.toHaveBeenCalled();
  });

  it.each([
    [196, 9, 7],
    [358, 10, 0],
  ] as const)(
    "T-MOB-S1600 a %i card draws a %i number and lowers the letter by %i",
    async (width, numberSize, drop) => {
      await open();
      await layout(width);
      expect(styleOf("face-0")).toMatchObject({ paddingTop: drop });
      expect(fontSize(0, "1")).toBe(numberSize);
    },
  );

  // Dark only: on light the block is the ink.
  it("T-MOB-S1601 a dark block has its own colour", async () => {
    jest.mocked(useColorScheme).mockReturnValue("dark");
    await open();
    expect(styleOf("cell-3")).toMatchObject({
      backgroundColor: dark.cellBlock,
    });
    jest.mocked(useColorScheme).mockReturnValue("light");
  });

  it.each([
    [5, 0],
    [7, -2.29],
  ] as const)(
    "T-MOB-S1604 a %ix board's letter rests %i below its line",
    async (size, margin) => {
      await open(size);
      await layout(358);
      await tap(0);
      await type("q");
      const letter = within(screen.getByTestId("face-0")).getByText("q");
      expect(
        (StyleSheet.flatten(letter.props.style as TextStyle) as TextStyle)
          .marginBottom,
      ).toBeCloseTo(margin, 1);
    },
  );

  it("T-MOB-S1602 a listed clue drops the direction a reader still hears", async () => {
    await open();
    await fireEvent.press(screen.getByTestId("clues-toggle"));
    expect(screen.getByTestId("clue-down-1").props.accessibilityLabel).toBe(
      "1 vertical · Junta, liga",
    );
    expect(screen.getByText("1 · Junta, liga")).toBeOnTheScreen();
    expect(styleOf("clue-bar")).toMatchObject({ justifyContent: "center" });
  });

  it("T-MOB-S1603 a key casts Termo's shadow and uses its letter", async () => {
    await open();
    const key = within(screen.getByTestId("keyface-q"));
    expect(key.getByTestId("raised-shadow")).toBeOnTheScreen();
    expect(
      StyleSheet.flatten(key.getByText("q").props.style as TextStyle),
    ).toMatchObject({ fontFamily: "Fraunces-600-20", fontSize: 15 });
  });
});
