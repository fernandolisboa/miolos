import { dailySudokuResponseSchema } from "@miolos/core";
import type { SudokuVariant } from "@miolos/games/sudoku";
import { FREE_PLAY_DATE, LEVEL_WEEKDAYS } from "@miolos/play/free-play/catalog";
import { generateFreeSudoku } from "@miolos/play/free-play/generate-sudoku";
import { sudokuLayoutMarks } from "@miolos/play/free-play/sudoku-layout";
import type { FreeSudokuPuzzle } from "@miolos/play/free-play/use-free-sudoku";
import { useFreeSudokuBoard } from "@miolos/play/free-play/use-free-sudoku-board";
import { messages } from "@miolos/play/i18n";
import { installPlatform } from "@miolos/play/platform";
import {
  settingsFrom,
  writeSettings,
  type Settings,
} from "@miolos/play/settings/settings";
import { sudokuCellLabel } from "@miolos/play/sudoku/cell-view";
import { DIGITS } from "@miolos/play/sudoku/engine";
import { boardHighlights } from "@miolos/play/sudoku/highlights";
import type { SudokuDigit, SudokuPlayState } from "@miolos/play/sudoku/state";
import { dark, light } from "@miolos/ui/tokens";
import {
  act,
  fireEvent,
  render,
  screen,
  within,
} from "@testing-library/react-native";
import { StyleSheet, type TextStyle, type ViewStyle } from "react-native";

import { nativePlatform } from "../src/platform/native-platform";
import { cellLook } from "../src/sudoku/cell-look";
import {
  boxRules,
  cellBox,
  pencilStrokes,
  regionBorders,
  sudokuGrid,
} from "../src/sudoku/geometry";
import { Keypad, KeypadSkeleton } from "../src/sudoku/keypad";
import { SudokuBoard, SudokuSkeleton } from "../src/sudoku/sudoku-board";
import {
  cell,
  digitKey,
  hidden,
  label,
  press,
  styleOf,
  tap,
  wrongDigit,
} from "./sudoku-helpers";

jest.mock("@miolos/play/sudoku/cell-view", () => {
  const actual = jest.requireActual<
    typeof import("@miolos/play/sudoku/cell-view")
  >("@miolos/play/sudoku/cell-view");
  return { ...actual, sudokuCellLabel: jest.fn(actual.sudokuCellLabel) };
});

jest.setTimeout(60_000);

installPlatform(nativePlatform);

const copy = messages.games.sudoku.play;

// The grid inside the card at 390 and at 360 px of screen width.
const SIDES = [336, 306] as const;
const SIDE = SIDES[0];

function puzzleOf(variant: SudokuVariant): FreeSudokuPuzzle {
  const made = generateFreeSudoku({
    seeds: [482, 483, 484],
    weekday: LEVEL_WEEKDAYS.leve,
    variant,
  });
  return {
    seed: made.seed,
    layout: made.layout,
    solution: made.solution as readonly SudokuDigit[],
    daily: dailySudokuResponseSchema.parse({
      game: "sudoku",
      date: FREE_PLAY_DATE,
      givens: made.givens,
      tier: made.tier,
    }),
  };
}

const classic = puzzleOf("classic");
const diagonal = puzzleOf("diagonal");
const formas = puzzleOf("irregular");

const { solution } = classic;
const { givens } = classic.daily;
const empty = givens.flatMap((digit, index) => (digit === 0 ? [index] : []));
const given = givens.findIndex((digit) => digit !== 0);
const rightAt = (index: number) => solution[index]!;

let state: SudokuPlayState;
let revealHint: () => void;

function Play({
  puzzle,
  glowing,
}: {
  readonly puzzle: FreeSudokuPuzzle;
  readonly glowing: boolean;
}) {
  const board = useFreeSudokuBoard(puzzle);
  state = board.state;
  revealHint = board.hint.onReveal;
  return (
    <>
      <SudokuBoard
        state={board.state}
        input={board.input}
        side={SIDE}
        glowing={glowing}
        solution={puzzle.solution}
      />
      <Keypad input={board.input} state={board.state} />
    </>
  );
}

async function open(
  puzzle = classic,
  {
    sudoku,
    ...patch
  }: Partial<Settings> & {
    readonly sudoku?: Partial<Settings["games"]["sudoku"]>;
  } = {},
) {
  const base = settingsFrom(null);
  writeSettings({
    ...base,
    ...patch,
    games: { ...base.games, sudoku: { ...base.games.sudoku, ...sudoku } },
  });
  return render(<Play puzzle={puzzle} glowing={false} />);
}

const digitStyles = () =>
  screen
    .getAllByText(/^\d$/)
    .map(
      (node) => StyleSheet.flatten(node.props.style as TextStyle) as TextStyle,
    );
const key = (name: string | RegExp) => screen.getByLabelText(name);
const run = (index: number, actionName: string) =>
  fireEvent(cell(index), "accessibilityAction", {
    nativeEvent: { actionName },
  });
const checked = (name: string | RegExp) =>
  (key(name).props.accessibilityState as { checked?: boolean }).checked;
const selectedIn = (index: number) =>
  (cell(index).props.accessibilityState as { selected: boolean }).selected;

const segments = (path: string) =>
  [...path.matchAll(/M([\d.]+) ([\d.]+)([VH])([\d.]+)/g)].map(
    ([, x, y, axis, end]) => ({
      x: Number(x),
      y: Number(y),
      down: axis === "V",
      end: Number(end),
    }),
  );

let now = 0;
beforeEach(() => {
  jest.clearAllMocks();
  now += 10_000;
  jest.spyOn(performance, "now").mockImplementation(() => now);
});
afterEach(() => {
  jest.restoreAllMocks();
});

describe("where the cells are", () => {
  it.each(SIDES)(
    "T-MOB-S650 leaves 34 px of tracks between ruled boxes (%i)",
    (side) => {
      const { cell: size, boxOf } = sudokuGrid(side, false);
      expect(size).toBeCloseTo((side - 34) / 9);
      expect(boxOf(1).left - boxOf(0).right).toBeCloseTo(3);
      expect(boxOf(3).left - boxOf(2).right).toBeCloseTo(8);
      expect(boxOf(27).top - boxOf(18).bottom).toBeCloseTo(8);
      expect(boxOf(80).right).toBeCloseTo(side);
      expect(boxOf(80).bottom).toBeCloseTo(side);
      expect(cellBox(false)(40, side)).toEqual(boxOf(40));
    },
  );

  it.each(SIDES)("T-MOB-S651 spaces Formas evenly, by 24 px (%i)", (side) => {
    const { cell: size, boxOf } = sudokuGrid(side, true);
    expect(size).toBeCloseTo((side - 24) / 9);
    expect(boxOf(3).left - boxOf(2).right).toBeCloseTo(3);
    expect(boxOf(80).right).toBeCloseTo(side);
    expect(cellBox(true)(40, side)).toEqual(boxOf(40));
  });

  it("T-MOB-S652 rules the boxes in the middle of their gaps, edge to edge", () => {
    const { boxOf } = sudokuGrid(SIDE, false);
    const lines = segments(boxRules(SIDE));
    expect(lines).toHaveLength(4);
    for (const [at, track] of [2, 5].entries()) {
      const middle = (boxOf(track).right + boxOf(track + 1).left) / 2;
      const [column, row] = lines.slice(2 * at, 2 * at + 2);
      expect(column).toMatchObject({ y: 0, down: true, end: SIDE });
      expect(column!.x).toBeCloseTo(middle);
      expect(row).toMatchObject({ x: 0, down: false, end: SIDE });
      expect(row!.y).toBeCloseTo(middle);
    }
  });

  it.each(SIDES)(
    "T-MOB-S653 borders the Formas regions in the gaps, inside the board (%i)",
    (side) => {
      const { boxOf } = sudokuGrid(side, true);
      const { regions } = formas.layout;
      const lines = segments(
        regionBorders(side, sudokuLayoutMarks(formas.layout)!.cells),
      );
      const right = regions.flatMap((region, index) =>
        index % 9 < 8 && regions[index + 1] !== region ? [index] : [],
      );
      const bottom = regions.flatMap((region, index) =>
        index < 72 && regions[index + 9] !== region ? [index] : [],
      );
      expect(lines.filter(({ down }) => down)).toHaveLength(right.length);
      expect(lines.filter(({ down }) => !down)).toHaveLength(bottom.length);
      lines
        .filter(({ down }) => down)
        .forEach(({ x, y, end }, at) => {
          const box = boxOf(right[at]!);
          expect(x).toBeCloseTo(box.right + 1.5);
          expect(y).toBeCloseTo(Math.max(0, box.top - 2.5));
          expect(end).toBeCloseTo(Math.min(side, box.bottom + 2.5));
        });
      for (const { x, y, end } of lines) {
        expect(Math.min(x, y, end)).toBeGreaterThanOrEqual(0);
        expect(Math.max(x, y, end)).toBeLessThanOrEqual(side);
      }
    },
  );

  it("T-MOB-S654 keeps the pencil stroke out of 62% of the half diagonal", () => {
    expect(pencilStrokes(100, { main: true, anti: false })).toBe(
      "M0 0L19 19M100 100L81 81",
    );
    expect(pencilStrokes(100, { main: false, anti: true })).toBe(
      "M100 0L81 19M0 100L19 81",
    );
  });
});

describe("how a cell looks", () => {
  it.each([
    ["light", light],
    ["dark", dark],
  ] as const)("T-MOB-S655 takes the site's colours (%s)", (_name, palette) => {
    const { accentSudoku, accentSudokuText, accentApp, paperDesk, ink, line } =
      palette;
    expect(cellLook(palette, "given", null)).toMatchObject({
      face: palette.paperTint,
      edge: line,
      ink,
      tint: null,
    });
    expect(cellLook(palette, "entered", null)).toMatchObject({
      face: paperDesk,
      edge: `${accentSudoku}80`,
      ink: accentSudoku,
      caret: accentSudoku,
    });
    expect(cellLook(palette, "entered", "unit")).toMatchObject({
      face: paperDesk,
      ink: accentSudokuText,
      tint: `${accentSudoku}12`,
    });
    expect(cellLook(palette, "given", "unit")).toMatchObject({
      face: palette.paperTint,
      ink,
      tint: `${accentSudoku}12`,
    });
    for (const tone of ["given", "entered"] as const) {
      expect(cellLook(palette, tone, "same-digit")).toMatchObject({
        face: accentSudoku,
        edge: accentSudoku,
        ink: paperDesk,
        caret: paperDesk,
        tint: null,
      });
    }
    for (const highlight of [null, "unit", "same-digit"] as const) {
      expect(cellLook(palette, "violating", highlight)).toMatchObject({
        face: paperDesk,
        edge: accentApp,
        ink: accentApp,
        tint: null,
      });
      expect(cellLook(palette, "hinted", highlight)).toMatchObject({
        face: paperDesk,
        edge: accentSudoku,
        ink: accentSudokuText,
        tint: `${accentSudoku}1A`,
      });
    }
  });
});

describe("the board", () => {
  it("T-MOB-S656 selects the tapped cell, a given too, and says so", async () => {
    await open();
    await tap(empty[0]!);
    expect(screen.getByTestId(`caret-${empty[0]!}`)).toBeOnTheScreen();
    expect(selectedIn(empty[0]!)).toBe(true);

    await tap(given);
    expect(screen.queryByTestId(`caret-${empty[0]!}`)).toBeNull();
    expect(selectedIn(given)).toBe(true);
    expect(label(given)).toContain("célula fixa");
    expect(styleOf(`face-${given}`).backgroundColor).toBe(light.accentSudoku);
  });

  it("T-MOB-S657 draws only the cells a moved selection changes", async () => {
    await open();
    const lit = (selected: number) =>
      boardHighlights({
        grid: givens,
        layout: classic.layout,
        selected,
        locked: null,
        spotlight: [],
        enabled: true,
      }).highlights;
    const from = empty[0]!;
    const next = empty.find((at) => at > from && at < 9)!;
    const [before, after] = [lit(from), lit(next)];
    const changed = givens.flatMap((_digit, at) =>
      at === from || at === next || before.get(at) !== after.get(at)
        ? [at]
        : [],
    );
    await tap(from);
    jest.mocked(sudokuCellLabel).mockClear();
    await tap(next);

    const drawn = jest
      .mocked(sudokuCellLabel)
      .mock.calls.map(([index]) => index);
    expect(drawn).toEqual(changed);
    expect(drawn.length).toBeLessThan(35);
  });

  it("T-MOB-S658 writes and erases through accessibility actions, never toggling", async () => {
    await open();
    const at = empty[0]!;
    const actions = cell(at).props.accessibilityActions as {
      name: string;
      label: string;
    }[];
    expect(actions.map(({ name }) => name)).toEqual([
      ...DIGITS.map(String),
      "erase",
    ]);
    expect(actions[0]!.label).toBe(copy.keypad.digitAria(1));
    expect(cell(given).props.accessibilityActions).toEqual([]);

    const digit = String(rightAt(at));
    await run(at, digit);
    await run(at, digit);
    expect(state.entries[at]).toBe(rightAt(at));
    expect(state.selected).toBe(at);
    await run(at, "erase");
    await run(at, "erase");
    expect(state.entries[at]).toBeNull();

    await press(copy.keypad.notingAria);
    expect(
      (cell(at).props.accessibilityActions as { label: string }[])[0]!.label,
    ).toBe(copy.keypad.noteDigitAria(1));
    await run(at, "4");
    await run(at, "4");
    expect(label(at)).toContain("rascunho 4");
  });

  it("T-MOB-S659 draws the notes and turns the matching one into a chip", async () => {
    await open();
    const at = empty[0]!;
    await tap(at);
    await press(copy.keypad.notingAria);
    expect(checked(copy.keypad.notingAria)).toBe(true);
    const seen = givens[given] as SudokuDigit;
    const other = seen === 9 ? 1 : 9;
    await press(copy.keypad.noteDigitAria(seen));
    await press(copy.keypad.noteDigitAria(other));

    const notes = () =>
      screen
        .getAllByTestId("note", hidden)
        .map(
          ({ props }) =>
            StyleSheet.flatten(props.style as ViewStyle) as ViewStyle,
        );
    expect(notes()).toHaveLength(2);
    expect(notes().every((style) => style.backgroundColor === undefined)).toBe(
      true,
    );
    await tap(given);
    expect(
      notes().filter((style) => style.backgroundColor === light.accentSudoku),
    ).toHaveLength(1);
  });

  it("T-MOB-S1643 keeps a matched note's chip off the notes beside it", async () => {
    await open();
    await tap(empty[0]!);
    await press(copy.keypad.notingAria);
    for (const digit of [1, 2, 3, 4, 5, 6, 7, 8, 9] as const) {
      await press(copy.keypad.noteDigitAria(digit));
    }
    await tap(given);
    const boxes = screen
      .getAllByTestId("note", hidden)
      .map(
        ({ props }) =>
          StyleSheet.flatten(props.style as ViewStyle) as Record<
            "left" | "top" | "width" | "height",
            number
          > &
            ViewStyle,
      );
    expect(boxes).toHaveLength(9);
    expect(
      boxes.filter((box) => box.backgroundColor === light.accentSudoku),
    ).toHaveLength(1);
    const covers = (a: (typeof boxes)[number], b: (typeof boxes)[number]) =>
      a.left + a.width > b.left + 1e-6 &&
      b.left + b.width > a.left + 1e-6 &&
      a.top + a.height > b.top + 1e-6 &&
      b.top + b.height > a.top + 1e-6;
    expect(
      boxes.filter((a) => boxes.some((b) => b !== a && covers(a, b))),
    ).toEqual([]);
  });

  it("T-MOB-S1646 gives a note's digit its whole line on the smallest card", async () => {
    await open();
    await tap(empty[0]!);
    await press(copy.keypad.notingAria);
    await press(copy.keypad.noteDigitAria(4));
    const digit = within(screen.getByTestId("note", hidden)).getByText(
      "4",
      hidden,
    );
    const { height, lineHeight } = StyleSheet.flatten(
      digit.props.style as TextStyle,
    ) as TextStyle;
    expect(height).toBe(lineHeight);
  });

  it("T-MOB-S660 sizes digits and notes by the card, as the site does", async () => {
    await open();
    await tap(empty[0]!);
    await press(copy.keypad.notingAria);
    await press(copy.keypad.noteDigitAria(1));
    const sizes = new Set(
      digitStyles().flatMap(({ fontSize }) =>
        fontSize === undefined || fontSize === 22 ? [] : [fontSize],
      ),
    );
    expect([...sizes].sort((a, b) => a - b)).toEqual([
      expect.closeTo(358 * 0.026),
      expect.closeTo(358 * 0.051),
    ]);
  });

  it("T-MOB-S661 freezes at the third mistake and marks the wrong cells", async () => {
    await open(classic, { mistakeLimit: true });
    for (const at of empty.slice(0, 3)) {
      await run(at, String(wrongDigit(rightAt(at))));
    }
    expect(screen.getAllByTestId("wrong-mark", hidden)).toHaveLength(3);
    await run(empty[3]!, String(rightAt(empty[3]!)));
    await press(digitKey(1));
    expect(state.entries[empty[3]!]).toBeNull();
  });

  it("T-MOB-S662 lights only the hint's cells, and the hinted cell keeps its look", async () => {
    await open();
    await tap(given);
    await act(() => {
      revealHint();
    });
    const { lastIndex, spotlight } = state.hint;
    expect(spotlight.length).toBeGreaterThan(0);
    expect(styleOf(`face-${lastIndex!}`).borderColor).toBe(light.accentSudoku);
    expect(styleOf(`face-${lastIndex!}`).backgroundColor).toBe(light.paperDesk);
    expect(styleOf(`face-${given}`).backgroundColor).toBe(light.paperTint);
  });

  it("T-MOB-S663 leaves the board unlit with the highlight setting off", async () => {
    await open(classic, { sudoku: { highlightSelection: false } });
    await tap(given);
    expect(styleOf(`face-${given}`).backgroundColor).toBe(light.paperTint);
    expect(screen.getByTestId(`caret-${given}`)).toBeOnTheScreen();
  });

  it("T-MOB-S664 names and strokes the diagonals, and borders the regions", async () => {
    const lines = () =>
      screen.getByTestId("board-lines", hidden).props.d as string;
    const { unmount } = await open(diagonal);
    expect(screen.getAllByTestId(/^stroke-/, hidden)).toHaveLength(17);
    expect(lines()).toBe(boxRules(SIDE));
    expect(label(0)).toContain("na diagonal");
    expect(label(40)).toContain("nas duas diagonais");
    await unmount();

    await open(formas);
    expect(screen.queryAllByTestId(/^stroke-/, hidden)).toHaveLength(0);
    expect(lines()).toBe(
      regionBorders(SIDE, sudokuLayoutMarks(formas.layout)!.cells),
    );
    expect(label(0)).toContain("região 1");
  });

  it("T-MOB-S665 glows from the selected cell", async () => {
    const { rerender } = await open();
    await tap(empty[5]!);
    await rerender(<Play puzzle={classic} glowing />);
    const delays = givens.map((_, at) => styleOf(`face-${at}`).animationDelay);
    expect(delays.indexOf(0)).toBe(empty[5]!);
    expect(delays.lastIndexOf(0)).toBe(empty[5]!);
  });

  it("T-MOB-S666 draws the ruled and the plain skeleton", async () => {
    const lines = () => screen.queryAllByTestId("board-lines", hidden);
    const { rerender } = await render(
      <SudokuSkeleton side={SIDE} plain={false} />,
    );
    expect(lines()).toHaveLength(1);
    await rerender(<SudokuSkeleton side={SIDE} plain />);
    expect(lines()).toHaveLength(0);
  });
});

describe("the keypad", () => {
  it("T-MOB-S670 writes on one tap and locks the digit on two", async () => {
    await open(classic, { sudoku: { lockDigit: true } });
    const [first, second] = [empty[0]!, empty[1]!];
    const digit = rightAt(first);
    await tap(first);
    await press(digitKey(digit));
    expect(state.entries[first]).toBe(digit);
    expect(checked(digitKey(digit))).toBe(false);

    now += 100;
    await press(digitKey(digit));
    expect(checked(digitKey(digit))).toBe(true);
    expect(state.entries[first]).toBeNull();

    now += 1_000;
    await tap(second);
    expect(state.entries[second]).toBe(digit);

    await press(copy.keypad.eraseAria);
    expect(state.entries[second]).toBeNull();
    expect(checked(digitKey(digit))).toBe(false);
  });

  it("T-MOB-S671 has no pressed state without the locked digit setting", async () => {
    await open();
    expect(checked(digitKey(1))).toBeUndefined();
    expect(key(digitKey(1)).props.accessibilityRole).toBe("button");
    await tap(empty[0]!);
    await press(digitKey(1));
    await tap(empty[1]!);
    expect(state.entries[empty[1]!]).toBeNull();
  });

  it("T-MOB-S672 checks a digit placed nine times and counts one past it", async () => {
    await open();
    const digit = 1;
    const missing = empty.filter((at) => rightAt(at) === digit);
    for (const at of missing) {
      await run(at, String(digit));
    }
    expect(key(copy.keypad.digitCompleteAria(digit))).toBeOnTheScreen();
    expect(screen.getByText("✓")).toBeOnTheScreen();
    const extra = empty.find((at) => rightAt(at) !== digit)!;
    await run(extra, String(digit));
    expect(key(copy.keypad.digitOverAria(digit, 10))).toBeOnTheScreen();
    expect(screen.getByText("10")).toBeOnTheScreen();
  });

  it("T-MOB-S673 has a skeleton with every key that takes no taps", async () => {
    await render(<KeypadSkeleton />);
    for (const button of screen.getAllByRole("button")) {
      expect(button).toBeDisabled();
    }
    expect(screen.getAllByRole("button")).toHaveLength(10);
    expect(key(copy.keypad.notingAria)).toBeDisabled();
  });
});
