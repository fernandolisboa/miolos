import { generateColoredNonogram } from "@miolos/games/colored-nonogram";
import { generateNonogram, solveNonogram } from "@miolos/games/nonogram";
import { coloredCopy } from "@miolos/play/colored-nonogram/copy";
import { LEVEL_WEEKDAYS } from "@miolos/play/free-play/catalog";
import { messages } from "@miolos/play/i18n";
import { nonogramCellLabel } from "@miolos/play/nonogram/cell-view";
import { installPlatform } from "@miolos/play/platform";
import { placeHintCard, type Box } from "@miolos/play/play/hint-card-place";
import {
  settingsFrom,
  writeSettings,
  type Settings,
} from "@miolos/play/settings/settings";
import { dark, light } from "@miolos/ui/tokens";
import {
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react-native";
import type { ReactNode } from "react";
import {
  Dimensions,
  processColor,
  StyleSheet,
  useColorScheme,
  type ViewStyle,
} from "react-native";
import type { PanGesture } from "react-native-gesture-handler";

import { PARTIDA_NONOGRAM, PartidaNonogram } from "../src/dev/partida-nonogram";
import { NonogramFreeScreen } from "../src/free-play/nonogram-free-screen";
import { BRUSH_HEIGHT } from "../src/nonogram/brush-toggle";
import { pictureFit, pictureGrid } from "../src/nonogram/geometry";
import { PictureCell } from "../src/nonogram/picture-cell";
import {
  coloredRails,
  classicRails,
  type Rails,
  drawnRuns,
} from "../src/nonogram/rails";
import { nativePlatform } from "../src/platform/native-platform";
import { BoardWell } from "../src/play/board-well";
import { feel } from "../src/play/haptics";
import { HintContext } from "../src/play/hint-context";
import { accentTint } from "../src/theme";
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
jest.mock("@miolos/play/nonogram/cell-view", () => {
  const actual = jest.requireActual<
    typeof import("@miolos/play/nonogram/cell-view")
  >("@miolos/play/nonogram/cell-view");
  return { nonogramCellLabel: jest.fn(actual.nonogramCellLabel) };
});
jest.mock("../src/nonogram/rails", () => {
  const actual = jest.requireActual<typeof import("../src/nonogram/rails")>(
    "../src/nonogram/rails",
  );
  return { ...actual, drawnRuns: jest.fn(actual.drawnRuns) };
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

const pickSeed = () => 483;
const plain = jest.fn(generateNonogram);
const colored = jest.fn(generateColoredNonogram);
const deps = {
  classico: { generate: plain, pickSeed },
  cores: { generate: colored, pickSeed },
};
const { play } = messages.games.nonogram;
const { level, variant, solved } = messages.freePlay;
const CORES = variant.aria(variant.cores);

const medium = generateNonogram(483, LEVEL_WEEKDAYS.medio);
const small = generateNonogram(483, LEVEL_WEEKDAYS.leve);
const smallColored = generateColoredNonogram(483, 5);
const fillsOf = (puzzle: typeof medium) => {
  const answer = solveNonogram(puzzle.clues);
  if (answer.status !== "solved") {
    throw new Error("the fixed board has no solution");
  }
  return answer.grid
    .flat()
    .flatMap((cell, at) => (cell === "filled" ? [at] : []));
};

// The side the grid has in a 358 by 602.5 well: card 358, grid 336.
const gridOf = (rails: Rails) => pictureGrid(rails, 336);
let grid = gridOf(classicRails(medium.clues));

function touch(eventType: number, index: number) {
  const { left, top } = grid.boxOf(index);
  return sendTouch(mockGesture, eventType, { x: left + 5, y: top + 5 });
}
async function tap(index: number) {
  await touch(DOWN, index);
  await touch(UP, index);
}
async function stroke(cells: readonly number[]) {
  await touch(DOWN, cells[0]!);
  for (const at of cells.slice(1)) {
    await touch(MOVE, at);
  }
  await touch(UP, cells.at(-1)!);
}

const hidden = { includeHiddenElements: true };
const cell = (index: number) => screen.getByTestId(`cell-${index}`);
const flat = (style: unknown) =>
  (StyleSheet.flatten(style as ViewStyle) ?? {}) as Record<string, unknown>;
const styleOf = (index: number) => flat(cell(index).props.style);
const label = (index: number) => cell(index).props.accessibilityLabel as string;
const mark = (index: number) => /: ([^,]+)/.exec(label(index))![1];
const cells = () => [...screen.getAllByTestId(/^cell-/).keys()];
const marked = (what: string) => cells().filter((at) => mark(at) === what);
const inside = (index: number, id: string) =>
  within(cell(index)).queryAllByTestId(id, hidden);
const press = (name: string | RegExp) =>
  fireEvent.press(screen.getByLabelText(name));
// react-native-svg hands a colour to the platform as a number.
const paintOf = (
  { props }: { props: Record<string, unknown> },
  part: "fill" | "stroke" = "fill",
) => (props[part] as { payload: number }).payload;
const drawn = (id: string) => screen.getByTestId(id, hidden);
const boxed = ({ left, top, right, bottom }: Box) => ({
  left,
  top,
  width: right - left,
  height: bottom - top,
});
const brush = (name: string) => {
  const button = screen.getByLabelText(name);
  const { width, backgroundColor } = flat(
    within(button).getByTestId("raised-face").props.style,
  );
  return {
    role: button.props.accessibilityRole as string,
    ...(button.props.accessibilityState as { checked: boolean }),
    width,
    backgroundColor,
  };
};
const chosen = (width: number) => ({
  role: "togglebutton",
  checked: true,
  width,
  backgroundColor: light.accentNonogram,
});
const resting = (width: number) => ({
  role: "togglebutton",
  checked: false,
  width,
  backgroundColor: undefined,
});
const clue = (kind: "row" | "column", index: number) =>
  screen.getByTestId(`clues-${kind}-${index}`);
const act = (index: number, actionName: string) =>
  fireEvent(cell(index), "accessibilityAction", {
    nativeEvent: { actionName },
  });

async function layout() {
  await fireEvent(screen.getByTestId("board-well"), "layout", {
    nativeEvent: { layout: { width: 358, height: 602.5 } },
  });
}

async function open(
  own: Partial<Settings["games"]["nonogram"]> = {},
  shared: Partial<Settings> = {},
) {
  const settings = settingsFrom(null);
  writeSettings({
    ...settings,
    ...shared,
    games: {
      ...settings.games,
      nonogram: { ...settings.games.nonogram, ...own },
    },
  });
  grid = gridOf(classicRails(medium.clues));
  await render(<NonogramFreeScreen deps={deps} />);
  await waitForBoard(10, 100);
}

async function waitForBoard(size: number, count: number) {
  await screen.findByText(new RegExp(`^${size} × ${size} · 0 de \\d+$`));
  await layout();
  expect(screen.getAllByTestId(/^cell-/)).toHaveLength(count);
}

// Yellow's and green's ink is the page's own on the light theme, not on the dark.
async function onDark(play: () => Promise<void>) {
  jest.mocked(useColorScheme).mockReturnValue("dark");
  try {
    await play();
  } finally {
    jest.mocked(useColorScheme).mockReturnValue("light");
  }
}

async function openSmall() {
  await press(level.aria(level.leve));
  await waitForBoard(5, 25);
  grid = gridOf(classicRails(small.clues));
}

async function openSmallColored(own: Parameters<typeof open>[0] = {}) {
  await open(own);
  await openSmall();
  await press(CORES);
  await waitForBoard(5, 25);
  grid = gridOf(coloredRails(smallColored.clues));
}

beforeEach(() => {
  jest.clearAllMocks();
});

describe("free Nonogram", () => {
  it("T-MOB-S885 fills with the chosen brush, and a second tap erases", async () => {
    await open();
    await tap(0);
    expect(mark(0)).toBe("preenchida");
    expect(styleOf(0).backgroundColor).toBe(light.accentNonogram);
    expect(screen.getByTestId("caret-0")).toBeOnTheScreen();
    await tap(0);
    expect(mark(0)).toBe("vazia");
    expect(styleOf(0).backgroundColor).toBe(light.paperDesk);

    await press(play.controls.crossAria);
    expect(brush(play.controls.crossAria)).toEqual(chosen(64));
    expect(brush(play.controls.fillAria)).toEqual(resting(64));
    await tap(0);
    expect(mark(0)).toBe("marcada");
    expect(inside(0, "cross")).toHaveLength(2);
    expect(feel).toHaveBeenCalledTimes(3);
  });

  it("T-MOB-S886 a drag fills the cells it enters, in one undo step", async () => {
    await open({ lineCross: "off" });
    await stroke([0, 1, 2, 12, 22]);
    expect(marked("preenchida")).toEqual([0, 1, 2, 12, 22]);
    expect(screen.getByTestId("caret-22")).toBeOnTheScreen();
    await press(messages.play.undo);
    expect(marked("preenchida")).toEqual([]);
    await press(messages.play.redo);
    expect(marked("preenchida")).toEqual([0, 1, 2, 12, 22]);
  });

  it("T-MOB-S887 keeps a drag on its first line when asked to", async () => {
    await open({ lineCross: "off", straightDrag: true });
    await stroke([0, 1, 12, 23, 34]);
    expect(marked("preenchida")).toEqual([0, 1, 2, 3, 4]);
  });

  it("T-MOB-S888 marks the rest of a formed line, and strikes and names its clue", async () => {
    await open();
    await stroke([13, 14, 15, 16, 17, 18]);
    expect(marked("marcada")).toEqual([10, 11, 12, 19]);
    const row = clue("row", 1);
    expect(row.props.accessibilityLabel).toBe(
      play.rowCluesAria(2, [6], [true]),
    );
    expect(flat(within(row).getByText("6").props.style)).toMatchObject({
      textDecorationLine: "line-through",
      color: light.ink2,
    });
    const open8 = flat(within(clue("row", 2)).getByText("8").props.style);
    expect(open8).toMatchObject({
      color: light.ink,
      fontVariant: ["tabular-nums"],
    });
    expect(open8).not.toHaveProperty("textDecorationLine");
    // The cell keeps the plain clue, so filling a line re-reads no neighbour.
    expect(cell(13).props.accessibilityHint).toBe(
      `${play.rowCluesAria(2, [6], [])}. ${play.columnCluesAria(4, [7], [])}`,
    );
  });

  it("T-MOB-S889 marks nothing and strikes nothing when both settings are off", async () => {
    await open({ lineCross: "off", strikePlacedRuns: false });
    await stroke([13, 14, 15, 16, 17, 18]);
    expect(marked("marcada")).toEqual([]);
    expect(clue("row", 1).props.accessibilityLabel).toBe(
      play.rowCluesAria(2, [6], []),
    );
  });

  it("T-MOB-S890 flags the wrong cells of a formed line in that mode", async () => {
    await open({ lineCross: "flag" });
    await stroke([10, 11, 12, 13, 14, 15]);
    for (const at of [10, 11, 12]) {
      expect(inside(at, "wrong-mark")).toHaveLength(1);
      expect(label(at)).toBe(
        messages.play.wrongCell(play.cellAria(2, at - 9, 1)),
      );
    }
    expect(inside(13, "wrong-mark")).toHaveLength(0);
  });

  it("T-MOB-S891 explains a hint, tints its line and rings the cell", async () => {
    await open();
    await press(/^Usar dica/);
    expect(screen.getByTestId("hint-card", hidden)).toBeOnTheScreen();
    const lit = accentTint(light, "nonogram", 0.08);
    const tinted = cells().filter(
      (at) =>
        cell(at).queryAll(
          (view) => flat(view.props.style).backgroundColor === lit,
        ).length > 0,
    );
    expect(tinted.length).toBeGreaterThan(0);
    const [hinted] = cells().filter((at) => mark(at) !== "vazia");
    const card = { width: 180, height: 76 };
    await fireEvent(drawn("hint-card"), "layout", {
      nativeEvent: { layout: card },
    });
    const rails = classicRails(medium.clues);
    const height = 358 + pictureFit(rails, 10, "classico", 390).taller;
    const edge = (602.5 - height - BRUSH_HEIGHT) / 2;
    const { left, top, right, bottom } = grid.boxOf(hinted!);
    const spot = placeHintCard(
      {
        left: left + 11,
        top: edge + top + 11,
        right: right + 11,
        bottom: edge + bottom + 11,
      },
      card,
      { left: 0, top: edge + 11, right: 358, bottom: edge + height },
    );
    const placed = flat(drawn("hint-card").parent!.props.style);
    expect(placed.left).toBeCloseTo(spot.left);
    expect(placed.top).toBeCloseTo(spot.top);
    const filled = mark(hinted!) === "preenchida";
    expect(flat(inside(hinted!, "ring")[0]!.props.style)).toMatchObject({
      borderWidth: 2,
      borderColor: filled ? light.paperDesk : light.accentNonogram,
    });
  });

  it("T-MOB-S892 freezes at the third wrong cell", async () => {
    await open({ lineCross: "off" }, { mistakeLimit: true });
    for (const at of [0, 90, 99]) {
      await tap(at);
    }
    await tap(45);
    expect(
      screen.getByLabelText(messages.play.mistakes.frozen),
    ).toBeOnTheScreen();
    expect(screen.getAllByTestId("wrong-mark", hidden)).toHaveLength(3);
  });

  it("T-MOB-S893 plays through labels and actions, which never toggle", async () => {
    await open();
    expect(cell(9).props.accessibilityActions).toEqual([
      { name: "fill", label: "preencher" },
      { name: "cross", label: "marcar" },
      { name: "erase", label: "apagar" },
    ]);
    for (const [action, value] of [
      ["fill", "preenchida"],
      ["cross", "marcada"],
      ["erase", "vazia"],
    ] as const) {
      await act(9, action);
      await act(9, action);
      expect(mark(9)).toBe(value);
    }
    await fireEvent(cell(9), "accessibilityTap");
    expect(mark(9)).toBe("preenchida");
  });

  it("T-MOB-S894 re-renders only the painted cell from the second cell on", async () => {
    await open({ lineCross: "off" });
    await touch(DOWN, 0);
    await touch(MOVE, 1);
    jest.mocked(nonogramCellLabel).mockClear();
    jest.mocked(BackLink).mockClear();
    jest.mocked(Raised).mockClear();
    jest.mocked(drawnRuns).mockClear();

    await touch(MOVE, 2);
    expect(mark(2)).toBe("preenchida");
    expect(
      new Set(
        jest.mocked(nonogramCellLabel).mock.calls.map(([index]) => index),
      ),
    ).toEqual(new Set([2]));
    expect(BackLink).not.toHaveBeenCalled();
    // The brushes, buttons and chips draw one too; this is the board's card.
    expect(Raised).toHaveBeenCalledTimes(1);
    expect(drawnRuns).not.toHaveBeenCalled();
  });

  it.each([
    ["light", light],
    ["dark", dark],
  ] as const)(
    "T-MOB-S895 draws the rules over the cells and the caret over the rules on the %s theme",
    async (scheme, palette) => {
      jest.mocked(useColorScheme).mockReturnValue(scheme);
      try {
        await open();
        await tap(0);
        expect(styleOf(0).backgroundColor).toBe(palette.accentNonogram);
        expect(styleOf(1).backgroundColor).toBe(palette.paperDesk);
        expect(screen.getByTestId("hairlines", hidden).props).toMatchObject({
          strokeWidth: 1,
          strokeOpacity: 0.5,
        });
        for (const id of ["hairlines", "group-lines", "frame-line"]) {
          expect(paintOf(drawn(id), "stroke")).toBe(processColor(palette.ink));
        }
        expect(flat(drawn("nonogram-field").props.style)).toMatchObject({
          backgroundColor: palette.ink,
        });
        expect(screen.getByTestId("group-lines", hidden).props).toMatchObject({
          strokeWidth: 2.5,
        });
        expect(screen.getByTestId("frame-line", hidden).props).toMatchObject({
          strokeWidth: 3,
        });
        const order = screen
          .getByTestId("nonogram-grid")
          .queryAll(({ props }) =>
            /^(cell-99|frame-line|caret-0)$/.test(String(props.testID)),
          )
          .map(({ props }) => props.testID as string);
        expect([...new Set(order)]).toEqual([
          "cell-99",
          "frame-line",
          "caret-0",
        ]);
        expect(flat(screen.getByTestId("caret-0").props.style)).toMatchObject({
          borderWidth: 2,
          borderColor: palette.ink,
        });
      } finally {
        jest.mocked(useColorScheme).mockReturnValue("light");
      }
    },
  );

  it("T-MOB-S896 glows on the solve, shows the painted picture and deals again", async () => {
    await open();
    await openSmall();
    for (const at of fillsOf(small)) {
      await act(at, "fill");
    }
    expect(feel).toHaveBeenLastCalledWith("won");
    expect(styleOf(fillsOf(small).at(-1)!)).toMatchObject({
      animationDelay: 0,
    });
    await screen.findByText(solved.stamp, {}, { timeout: 5_000 });
    const picture = screen.getByLabelText(solved.pictureAria);
    const part = (id: string) => within(picture).queryByTestId(id, hidden);
    expect(paintOf(part("silhouette")!)).toBe(
      processColor(light.accentNonogram),
    );
    expect(paintOf(part("tone-r")!)).toBe(processColor(light.toneR));
    expect(paintOf(part("outline")!, "stroke")).toBe(processColor(light.ink));
    expect(part("outline")!.props.strokeWidth).toBeCloseTo((1.5 * 5) / 132);
    const wipe = part("wipe")!;
    const box = flat(wipe.parent!.props.style);
    const sweep = box.width as number;
    // At least the picture's diagonal, around its centre.
    expect(sweep).toBeGreaterThan(132 * Math.SQRT2);
    expect(box).toMatchObject({
      left: (132 - sweep) / 2,
      top: (132 - sweep) / 2,
      height: sweep,
    });
    expect(flat(wipe.props.style)).toMatchObject({
      height: sweep,
      animationDelay: 250,
      animationDuration: 900,
      animationName: { from: { width: 0 }, to: { width: sweep } },
    });
    // Turned one way and back, the clip grows from the top left corner.
    expect(flat(wipe.parent!.props.style).transform).toEqual([
      { rotate: "45deg" },
    ]);
    expect(
      flat((wipe.children[0] as typeof wipe).props.style).transform,
    ).toEqual([{ rotate: "-45deg" }]);
    await fireEvent.press(screen.getByText(solved.again.nonogram));
    await screen.findByText(play.progressShort(5, 0, 15));
    expect(plain).toHaveBeenLastCalledWith(483, LEVEL_WEEKDAYS.leve);
  });

  it("T-MOB-S897 shows the picture at once with the end animation off", async () => {
    await open({}, { endAnimation: false });
    await openSmall();
    for (const at of fillsOf(small)) {
      await act(at, "fill");
    }
    await screen.findByLabelText(solved.pictureAria);
    expect(screen.getByTestId("tone-r", hidden)).toBeOnTheScreen();
    expect(screen.queryByTestId("wipe", hidden)).toBeNull();
  });

  it("T-MOB-S898 deals Difícil on a 15 × 15 board, over the width of a small phone", async () => {
    const window = Dimensions.get("window");
    Dimensions.set({ window: { ...window, width: 360, height: 640 } });
    try {
      await open();
      await press(level.aria(level.dificil));
      await waitForBoard(15, 225);
      expect(plain).toHaveBeenLastCalledWith(483, LEVEL_WEEKDAYS.dificil);
      expect(
        flat(screen.getByTestId("board-well").props.style).minHeight,
      ).toBeGreaterThanOrEqual(328 + 32 + 75);
    } finally {
      Dimensions.set({ window });
    }
  });

  it("T-MOB-S1728 draws bare row clues apart, on a phone's thinner card that gives the cells its room", async () => {
    const window = Dimensions.get("window");
    Dimensions.set({ window: { ...window, width: 390, height: 844 } });
    const gap = (kind: "row" | "column") => flat(clue(kind, 0).props.style).gap;
    try {
      await open();
      await openSmall();
      expect(gap("row")).toBe(4);
      expect(gap("column")).toBe(2);
      const card = within(screen.getByTestId("board-card", hidden));
      expect(
        flat(card.getAllByTestId("raised-face", hidden)[0]!.props.style)
          .padding,
      ).toBe(6);
      // The 358 card less its two 6 + 1 edges.
      expect(flat(drawn("nonogram-grid").props.style).width).toBeCloseTo(
        344,
        0,
      );
      await press(CORES);
      await waitForBoard(5, 25);
      expect(gap("row")).toBe(2);
    } finally {
      Dimensions.set({ window });
    }
  });

  it("T-MOB-S899 shows an empty board while generating, and the error card after a failure", async () => {
    let fail = () => undefined as void;
    const waits = jest.fn(
      () =>
        new Promise<never>((_resolve, reject) => {
          fail = () => {
            reject(new Error("no worker"));
          };
        }),
    );
    await render(
      <NonogramFreeScreen
        deps={{ classico: { generate: waits }, cores: { generate: waits } }}
      />,
    );
    await layout();
    expect(
      screen.getByText(messages.freePlay.generating, hidden),
    ).toBeOnTheScreen();
    expect(screen.queryByTestId("cell-0", hidden)).toBeNull();
    expect(flat(drawn("nonogram-field").props.style)).toMatchObject({
      backgroundColor: light.paperTint,
    });
    expect(drawn("hairlines")).toBeOnTheScreen();
    expect(screen.getAllByText("0", hidden)).toHaveLength(20);
    const { crossAria, fillAria } = play.controls;
    for (const name of [crossAria, fillAria]) {
      expect(screen.getByLabelText(name, hidden)).toHaveProp(
        "accessibilityState",
        { checked: false },
      );
    }

    await waitFor(() => {
      expect(waits).toHaveBeenCalledTimes(1);
    });
    fail();
    await screen.findByText(messages.freePlay.error.title);
    await fireEvent.press(screen.getByText(messages.freePlay.error.retry));
    await waitFor(() => {
      expect(waits).toHaveBeenCalledTimes(2);
    });
    await press(CORES);
    await waitFor(() => {
      expect(waits).toHaveBeenCalledTimes(3);
    });
  });

  it("T-MOB-S900 the flows' boards have the cells they name, and can be finished", async () => {
    await render(<PartidaNonogram />);
    await waitForBoard(10, 100);
    expect(PARTIDA_NONOGRAM.classico.pickSeed()).toBe(483);
    for (const at of [13, 14, 15, 16, 17, 18]) {
      await act(at, "fill");
    }
    expect([10, 11, 12, 19].map(label)).toEqual([
      "linha 2, coluna 1: marcada",
      "linha 2, coluna 2: marcada",
      "linha 2, coluna 3: marcada",
      "linha 2, coluna 10: marcada",
    ]);
    await press(level.aria(level.leve));
    await waitForBoard(5, 25);
    expect(fillsOf(small)).toEqual([
      1, 2, 3, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 16, 18,
    ]);
    await press(CORES);
    await waitForBoard(5, 25);
    const toned = (tone: number) =>
      smallColored.solution.flatMap((value, at) =>
        value === tone ? [at] : [],
      );
    expect(toned(1)).toEqual([
      1, 3, 6, 7, 8, 11, 12, 13, 16, 17, 18, 21, 22, 23,
    ]);
    expect(toned(2)).toEqual([0, 4, 5, 9]);
  });
});

describe("where the board draws", () => {
  it("T-MOB-S908 puts each cell, clue, rule and the caret on the grid it is touched on", async () => {
    await open();
    for (const at of [0, 14, 55, 99]) {
      expect(styleOf(at)).toMatchObject(boxed(grid.boxOf(at)));
    }
    await tap(38);
    expect(flat(screen.getByTestId("caret-38").props.style)).toMatchObject(
      boxed(grid.boxOf(38)),
    );

    const { columns, rows } = grid;
    const [left, top, right, bottom] = [
      columns[0]!,
      rows[0]!,
      columns[10]!,
      rows[10]!,
    ];
    expect(flat(clue("row", 3).props.style)).toMatchObject({
      ...boxed({ left: 0, top: rows[3]!, right: left, bottom: rows[4]! }),
      flexDirection: "row",
      justifyContent: "flex-end",
    });
    expect(flat(clue("column", 3).props.style)).toMatchObject({
      ...boxed({ left: columns[3]!, top: 0, right: columns[4]!, bottom: top }),
      justifyContent: "flex-end",
    });
    for (const id of ["nonogram-field", "rules"]) {
      expect(flat(drawn(id).props.style)).toMatchObject(
        boxed({ left, top, right, bottom }),
      );
    }
    expect(flat(drawn("nonogram-grid").props.style)).toMatchObject({
      width: right,
      height: bottom,
    });
    const [width, height] = [right - left, bottom - top];
    const canvas = within(drawn("rules")).getByTestId("rules-svg", hidden);
    expect(canvas.props).toMatchObject({ width, height });
    expect(drawn("frame-line").props).toMatchObject({
      x: 1.5,
      y: 1.5,
      width: width - 3,
      height: height - 3,
    });
    const line = (track: number, half: number) =>
      `M${columns[track]! - left + half} 0v${bottom - top}M0 ${rows[track]! - top + half}h${right - left}`;
    expect(drawn("hairlines").props.d).toBe(
      [1, 2, 3, 4, 6, 7, 8, 9].map((track) => line(track, 0.5)).join(""),
    );
    expect(drawn("group-lines").props.d).toBe(line(5, 1.25));
  });

  it("T-MOB-S909 keeps a ✕ between the rules around its cell", async () => {
    await open();
    await press(play.controls.crossAria);
    for (const [at, insets, across] of [
      [0, { left: 3, top: 3, right: 0, bottom: 0 }, 3],
      [55, { left: 2.5, top: 2.5, right: 0, bottom: 0 }, 2.5],
      [99, { left: 1, top: 1, right: 3, bottom: 3 }, 4],
    ] as const) {
      await tap(at);
      const { width, height } = boxed(grid.boxOf(at));
      expect(flat(inside(at, "inner")[0]!.props.style)).toMatchObject(insets);
      const strokes = inside(at, "cross").map(({ props }) => flat(props.style));
      expect(strokes.map(({ transform }) => transform)).toEqual([
        [{ rotate: "45deg" }],
        [{ rotate: "-45deg" }],
      ]);
      for (const stroke of strokes) {
        expect(stroke.width).toBeCloseTo(
          0.6 * (Math.min(width, height) - across),
        );
        expect(stroke).toMatchObject({
          height: 1.5,
          backgroundColor: light.ink2,
        });
      }
    }
  });

  it.each([
    ["a fill", null, 1, light.paperDesk],
    ["a ✕", null, 0, light.accentNonogram],
    ["a tone", ["y", "g"] as const, 2, light.inkOnToneG],
  ])(
    "T-MOB-S910 rings a hint on %s in a colour that shows there",
    async (_name, tones, value, color) => {
      await render(
        <PictureCell
          index={0}
          size={5}
          left={0}
          top={0}
          width={40}
          height={40}
          tones={tones}
          value={value}
          wrong={false}
          hinted
          spotlit={false}
          clues=""
          glowDelay={null}
          onActivate={jest.fn()}
          onWrite={jest.fn()}
        />,
      );
      expect(flat(inside(0, "ring")[0]!.props.style)).toMatchObject({
        borderWidth: 2,
        borderColor: color,
      });
    },
  );

  it("T-MOB-S911 places the hint card over a card taller than wide", async () => {
    const cellBox = () => ({ left: 100, top: 200, right: 130, bottom: 230 });
    const spot = async (taller: number) => {
      const { unmount } = await render(
        <HintContext value={{ text: "dica", cell: 0 }}>
          <BoardWell
            game="nonogram"
            fit={
              pictureFit(classicRails(medium.clues), 10, "classico", 390).fit
            }
            taller={taller}
            cellBox={cellBox}
          >
            {() => null}
          </BoardWell>
        </HintContext>,
      );
      await layout();
      await fireEvent(drawn("hint-card"), "layout", {
        nativeEvent: { layout: { width: 180, height: 76 } },
      });
      const { top } = flat(drawn("hint-card").parent!.props.style);
      await unmount();
      return top;
    };
    // The card is centred: 40 dp more of it start 20 dp higher.
    const top = (602.5 - 358) / 2 + 7 + 200 - 8 - 76;
    expect(await spot(0)).toBeCloseTo(top);
    expect(await spot(40)).toBeCloseTo(top - 20);
  });
});

describe("free Cores", () => {
  it("T-MOB-S901 the toggle deals a coloured board and goes back", async () => {
    await open();
    const toggle = () => {
      const button = screen.getByLabelText(CORES);
      const { borderColor, backgroundColor } = flat(
        (button.children[0] as typeof button).props.style,
      );
      return {
        ...(button.props.accessibilityState as object),
        borderColor,
        backgroundColor,
      };
    };
    expect(toggle()).toMatchObject({
      checked: false,
      borderColor: light.line,
      backgroundColor: light.paperCard,
    });
    const icon = () =>
      screen
        .getAllByTestId("grid-icon-tone", hidden)
        .map((tone) => paintOf(tone));
    expect(new Set(icon())).toEqual(
      new Set([processColor(light.accentNonogram)]),
    );
    await press(CORES);
    await waitForBoard(10, 100);
    expect(colored).toHaveBeenLastCalledWith(483, 10);
    expect(toggle()).toMatchObject({
      checked: true,
      borderColor: light.ink,
      backgroundColor: light.paperTint,
    });
    expect(icon().slice(0, 4)).toEqual(
      [light.toneR, light.toneY, light.toneG, light.toneB].map((color) =>
        processColor(color),
      ),
    );
    await press(CORES);
    await waitForBoard(10, 100);
    expect(screen.getByLabelText(play.controls.fillAria)).toBeOnTheScreen();
  });

  it("T-MOB-S902 paints with the chosen colour, draws it and names it", async () => {
    await openSmallColored({ lineCross: "off" });
    const yellow = coloredCopy.swatchAria("amarelo");
    const green = coloredCopy.swatchAria("verde");
    expect(brush(yellow)).toEqual(chosen(36));
    expect(brush(play.controls.crossAria)).toEqual(resting(36));
    expect(
      ["swatch-y", "swatch-g"].map(
        (id) => flat(screen.getByTestId(id).props.style).backgroundColor,
      ),
    ).toEqual([light.toneY, light.toneG]);
    await tap(1);
    expect(label(1)).toBe(coloredCopy.cellAria(1, 2, "amarelo"));
    expect(styleOf(1).backgroundColor).toBe(light.toneY);
    await press(green);
    expect(brush(green)).toEqual(chosen(36));
    expect(brush(yellow)).toEqual(resting(36));
    await tap(1);
    expect(mark(1)).toBe("verde");
    expect(styleOf(1).backgroundColor).toBe(light.toneG);
    await press(play.controls.crossAria);
    await tap(1);
    expect(mark(1)).toBe("marcada");
    expect(brush(green)).toEqual(resting(36));
  });

  it("T-MOB-S903 a screen reader's paint never toggles, and follows the colour", async () => {
    await openSmallColored({ lineCross: "off" });
    await press(coloredCopy.swatchAria("verde"));
    expect(cell(0).props.accessibilityActions).toContainEqual({
      name: "fill",
      label: "pintar com a cor escolhida",
    });
    await act(0, "fill");
    await act(0, "fill");
    expect(mark(0)).toBe("verde");
    await press(coloredCopy.swatchAria("amarelo"));
    await act(0, "fill");
    expect(mark(0)).toBe("amarelo");
  });

  it("T-MOB-S912 rings the caret in the ink of the colour under it", async () => {
    await onDark(async () => {
      await openSmallColored({ lineCross: "off" });
      const caret = () =>
        flat(screen.getByTestId("caret-1").props.style).borderColor;
      await tap(1);
      expect(caret()).toBe(dark.inkOnToneY);
      await tap(1);
      expect(caret()).toBe(dark.ink);
    });
  });

  it("T-MOB-S913 leaves the brushes alone from the second painted cell on", async () => {
    await openSmallColored({ lineCross: "off" });
    await touch(DOWN, 0);
    await touch(MOVE, 1);
    jest.mocked(Raised).mockClear();
    await touch(MOVE, 2);
    expect(mark(2)).toBe("amarelo");
    expect(Raised).toHaveBeenCalledTimes(1);
  });

  it("T-MOB-S904 puts each clue on its colour, and strikes a placed one with a bar", async () => {
    await onDark(async () => {
      await openSmallColored();
      const row = clue("row", 0);
      expect(row.props.accessibilityLabel).toBe(
        play.rowCluesAria(
          1,
          ["1 verde", "1 amarelo", "1 amarelo", "1 verde"],
          [],
        ),
      );
      const chips = within(row)
        .getAllByText("1", hidden)
        .map((text) => flat(text.props.style).color);
      expect(chips).toEqual([
        dark.inkOnToneG,
        dark.inkOnToneY,
        dark.inkOnToneY,
        dark.inkOnToneG,
      ]);
      const chip = (tone: string) => ({
        backgroundColor: tone,
        borderWidth: 1,
        borderColor: dark.ink,
      });
      expect(
        within(row)
          .getAllByText("1", hidden)
          .map((text) => flat(text.parent!.props.style)),
      ).toMatchObject(
        [dark.toneG, dark.toneY, dark.toneY, dark.toneG].map(chip),
      );
      expect(within(row).queryAllByTestId("strike", hidden)).toHaveLength(0);
      await stroke([11, 12, 13]);
      const struck = within(clue("row", 2)).getAllByTestId("strike", hidden);
      expect(struck.map(({ props }) => flat(props.style))).toMatchObject([
        { height: 2, backgroundColor: dark.inkOnToneY },
      ]);
    });
  });

  it("T-MOB-S905 edges a wrong mark in the colour's ink, and rings one hinted cell", async () => {
    await openSmallColored({ lineCross: "off", showErrors: true });
    await tap(2);
    expect(
      flat(inside(2, "wrong-mark")[0]!.props.style).backgroundImage,
    ).toContain(`${light.inkOnToneY} 66%`);
    await press(/^Usar dica/);
    const ringed = cells().filter((at) => inside(at, "ring").length > 0);
    expect(ringed).toHaveLength(1);
  });

  it("T-MOB-S906 finishes with the picture in its colours", async () => {
    await openSmallColored({ lineCross: "off" });
    for (const [tone, name] of [
      [1, "amarelo"],
      [2, "verde"],
    ] as const) {
      await press(coloredCopy.swatchAria(name));
      for (const [at, value] of smallColored.solution.entries()) {
        if (value === tone) {
          await act(at, "fill");
        }
      }
    }
    await screen.findByText(solved.stamp, {}, { timeout: 5_000 });
    expect(["tone-y", "tone-g"].map((id) => paintOf(drawn(id)))).toEqual(
      [light.toneY, light.toneG].map((color) => processColor(color)),
    );
  });
});
