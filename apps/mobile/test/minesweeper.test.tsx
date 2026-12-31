import {
  MINESWEEPER_LEVELS,
  newMinesweeperGame,
  openMinesweeperCell,
} from "@miolos/games/minesweeper";
import {
  readBestTime,
  readCustomSize,
  saveBestTime,
  saveCustomSize,
} from "@miolos/play/free-play/minesweeper-store";
import { messages } from "@miolos/play/i18n";
import { minesweeperFreeMessages } from "@miolos/play/minesweeper/free-messages";
import { minesweeperMessages } from "@miolos/play/minesweeper/messages";
import {
  minesweeperCellLabel,
  type CellView,
} from "@miolos/play/minesweeper/view";
import { installPlatform } from "@miolos/play/platform";
import {
  readSettings,
  settingsFrom,
  writeSettings,
  type Settings,
} from "@miolos/play/settings/settings";
import { MINE_GLYPHS } from "@miolos/ui/mine-glyphs";
import { dark, light } from "@miolos/ui/tokens";
import {
  act,
  fireEvent,
  render,
  screen,
  within,
} from "@testing-library/react-native";
import type { ReactNode } from "react";
import {
  AccessibilityInfo,
  Dimensions,
  Keyboard,
  processColor,
  StyleSheet,
  useColorScheme,
  type ViewStyle,
} from "react-native";
import type { ManualGesture } from "react-native-gesture-handler";

import { copy } from "../src/copy";
import {
  PARTIDA_CAMPO_MINADO,
  PartidaCampoMinado,
} from "../src/dev/partida-campo-minado";
import { MinesweeperFreeScreen } from "../src/free-play/minesweeper-free-screen";
import { gridWidth, minefieldGrid } from "../src/minesweeper/layout";
import { MineFace } from "../src/minesweeper/mine-cell";
import { nativePlatform } from "../src/platform/native-platform";
import { feel } from "../src/play/haptics";
import { accentTint, mix } from "../src/theme";
import { Raised } from "../src/ui/raised";
import { CANCEL, DOWN, sendTouch, UP } from "./touch";

let mockGesture: ManualGesture;
jest.mock("react-native-gesture-handler", () => ({
  ...jest.requireActual<object>("react-native-gesture-handler"),
  GestureDetector: (props: { gesture: ManualGesture; children: ReactNode }) => {
    mockGesture = props.gesture;
    return props.children;
  },
}));
jest.mock("@miolos/play/minesweeper/view", () => {
  const actual = jest.requireActual<
    typeof import("@miolos/play/minesweeper/view")
  >("@miolos/play/minesweeper/view");
  return {
    ...actual,
    minesweeperCellLabel: jest.fn(actual.minesweeperCellLabel),
  };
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

const { beginner, intermediate, expert } = MINESWEEPER_LEVELS;
const { levels, custom, best } = minesweeperFreeMessages;
const { tap: tapCopy, progressShort } = minesweeperMessages;
const solved = messages.freePlay.solved;
const RESET = messages.games.minesweeper.play.reset;
const { marks } = copy.minesweeper;
const announce = jest.spyOn(AccessibilityInfo, "announceForAccessibility");

// What a 358 by 480 well gives Iniciante.
const NINE = minefieldGrid(beginner, false, gridWidth(352));
let grid = NINE;
const window = Dimensions.get("window");

const touch = (eventType: number, index: number) => {
  const { left, top } = grid.cells[index]!;
  return sendTouch(mockGesture, eventType, { x: left + 5, y: top + 5 });
};
const wait = (ms: number) => act(() => jest.advanceTimersByTime(ms));
async function tap(index: number) {
  await touch(DOWN, index);
  await touch(UP, index);
}
async function hold(index: number) {
  await touch(DOWN, index);
  await wait(350);
  await touch(UP, index);
}

const hidden = { includeHiddenElements: true };
const cell = (index: number) => screen.getByTestId(`cell-${index}`);
const flat = (style: unknown) =>
  (StyleSheet.flatten(style as ViewStyle) ?? {}) as Record<string, unknown>;
const styleById = (id: string) => flat(screen.getByTestId(id).props.style);
const styleOf = (index: number) => flat(cell(index).props.style);
const label = (index: number) => cell(index).props.accessibilityLabel as string;
const what = (index: number) => label(index).split(": ")[1];
const press = (name: string | RegExp) =>
  fireEvent.press(screen.getByLabelText(name));
const sunk = () =>
  screen
    .getAllByTestId(/^cell-/)
    .flatMap((view, index) =>
      flat(view.props.style).backgroundColor === light.cellOpen &&
      / (fechada|interrogação)$/.test(view.props.accessibilityLabel as string)
        ? [index]
        : [],
    );
const levelChip = (level: "beginner" | "intermediate" | "expert") => {
  const { rows, columns, mines } = MINESWEEPER_LEVELS[level];
  return levels.aria(levels[level], rows, columns, mines);
};
const timer = () => screen.getByRole("timer");

const expertFrom15 = () =>
  openMinesweeperCell(
    newMinesweeperGame(expert, PARTIDA_CAMPO_MINADO.pickSeed()),
    15,
  );

async function layout(width = 358, height = 480) {
  await fireEvent(screen.getByTestId("board-well"), "layout", {
    nativeEvent: { layout: { width, height } },
  });
}

async function open(patch: Partial<Settings> = {}) {
  writeSettings({ ...settingsFrom(null), ...patch });
  await render(<PartidaCampoMinado />);
  await layout();
}

const questions = (questionMarks: boolean): Partial<Settings> => {
  const { games } = settingsFrom(null);
  return { games: { ...games, minesweeper: { questionMarks } } };
};

beforeEach(() => {
  jest.useFakeTimers();
  jest.clearAllMocks();
  nativePlatform.storage.open()?.removeItem("miolos-minesweeper");
  grid = NINE;
});
afterEach(() => {
  jest.useRealTimers();
  Dimensions.set({ window });
  jest.mocked(useColorScheme).mockReturnValue("light");
});

// react-native-svg hands its paint over as a processed colour.
const painted = (paint: unknown) =>
  (paint as { payload?: number } | null | undefined)?.payload ?? null;

describe.each([
  ["light", light],
  ["dark", dark],
] as const)("a cell on the %s theme", (scheme, palette) => {
  const draw = async (view: CellView, pressed = false) => {
    jest.mocked(useColorScheme).mockReturnValue(scheme);
    await render(
      <MineFace
        testID="face"
        left={3}
        top={4}
        size={25}
        fontSize={15}
        view={view}
        sunk={pressed}
      />,
    );
    const face = screen.getByTestId("face", hidden);
    return { face: flat(face.props.style), inside: within(face) };
  };
  const covered = {
    backgroundColor: palette.cellCover,
    borderTopWidth: 2,
    borderLeftWidth: 2,
    borderBottomWidth: 3,
    borderRightWidth: 3,
    borderTopColor: mix("white", palette.cellCover, 0.4),
    borderLeftColor: mix("white", palette.cellCover, 0.4),
    borderBottomColor: mix("black", palette.cellCover, 0.28),
    borderRightColor: mix("black", palette.cellCover, 0.28),
  };
  const opened = {
    backgroundColor: palette.cellOpen,
    borderTopWidth: 1,
    borderLeftWidth: 1,
    borderColor: mix("black", palette.cellOpen, 0.16),
    borderBottomColor: "transparent",
    borderRightColor: "transparent",
  };
  const place = {
    position: "absolute",
    left: 3,
    top: 4,
    width: 25,
    height: 25,
    alignItems: "center",
    justifyContent: "center",
  };

  it.each([
    ["hidden", covered],
    ["flag", covered],
    ["question", covered],
    ["mine", opened],
    ["wrongFlag", opened],
    [
      "hit",
      {
        ...opened,
        backgroundColor: mix(palette.accentApp, palette.cellOpen, 0.3),
      },
    ],
    [0, opened],
    [3, opened],
  ] as const)(
    "T-MOB-S1002 gives %s its face and its bevel",
    async (view, face) => {
      const drawn = (await draw(view)).face;
      expect(drawn).toMatchObject({ ...place, ...face });
      expect("borderBottomWidth" in drawn).toBe("borderBottomWidth" in face);
    },
  );

  it.each(["hidden", "question", "flag"] as const)(
    "T-MOB-S1003 a sunk %s looks open and keeps its glyph",
    async (view) => {
      const { face, inside } = await draw(view, true);
      expect(face).toMatchObject(opened);
      expect(face).not.toHaveProperty("borderBottomWidth");
      expect(inside.queryAllByTestId("flag")).toHaveLength(
        view === "flag" ? 1 : 0,
      );
      expect(inside.queryAllByText("?")).toHaveLength(
        view === "question" ? 1 : 0,
      );
    },
  );

  it.each([1, 2, 3, 4, 5, 6, 7, 8] as const)(
    "T-MOB-S1004 writes %i in its own colour",
    async (view) => {
      const { inside } = await draw(view);
      const digit = inside.getByText(String(view));
      expect(digit).toHaveProp("allowFontScaling", false);
      expect(flat(digit.props.style)).toMatchObject({
        color: palette[`mine${view}`],
        fontFamily: "InstrumentSans-700",
        fontSize: 15,
        lineHeight: 18,
        fontVariant: ["tabular-nums"],
      });
    },
  );

  it("T-MOB-S1005 draws the flag, the crossed flag, the mine, the question and nothing", async () => {
    const parts = async (view: CellView) => {
      const { inside } = await draw(view);
      const drawn = ["flag", "mine"].flatMap((id) =>
        inside.queryAllByTestId(id),
      );
      const paths = drawn.flatMap((svg) => {
        expect(svg.props).toMatchObject({
          width: 18,
          height: 18,
          minX: 0,
          minY: 0,
          vbWidth: 24,
          vbHeight: 24,
        });
        return svg.queryAll((node) => "d" in node.props || "r" in node.props);
      });
      const text = inside.queryByText("?");
      await screen.unmount();
      return paths.length === 0
        ? text && flat(text.props.style).color
        : paths.map(({ props }) => ({
            d: (props.d ?? [props.cx, props.cy, props.r].join(" ")) as string,
            fill: painted(props.fill),
            stroke: painted(props.stroke),
            width: props.strokeWidth as unknown,
          }));
    };
    const { ink2 } = palette;
    const [ink, accentApp] = [palette.ink, palette.accentApp].map((color) =>
      processColor(color),
    );
    const flag = [
      { d: MINE_GLYPHS.pole, fill: null, stroke: ink, width: 2 },
      { d: MINE_GLYPHS.cloth, fill: accentApp, stroke: null },
    ];
    const mine = [
      { d: MINE_GLYPHS.spikes, fill: null, stroke: ink, width: 2 },
      { d: "12 12 6", fill: ink, stroke: null },
    ];
    expect(await parts("flag")).toEqual(flag);
    expect(await parts("wrongFlag")).toEqual([
      ...flag,
      { d: MINE_GLYPHS.cross, fill: null, stroke: accentApp, width: 2.5 },
    ]);
    expect(await parts("mine")).toEqual(mine);
    expect(await parts("hit")).toEqual(mine);
    expect(await parts("question")).toBe(ink2);
    expect(await parts("hidden")).toBeNull();
    expect(await parts(0)).toBeNull();
  });
});

describe("free Campo Minado", () => {
  it("T-MOB-S1006 opens with a tap, flags with a hold, and counts the mines left", async () => {
    await open();
    expect(screen.getByText(progressShort(10))).toBeOnTheScreen();
    await hold(2);
    expect(what(2)).toBe("bandeira");
    expect(screen.getByText(progressShort(9))).toBeOnTheScreen();
    await tap(2);
    expect(what(2)).toBe("bandeira");
    await tap(0);
    expect([0, 1, 12, 3].map(what)).toEqual([
      "vazia",
      "1 mina em volta",
      "2 minas em volta",
      "fechada",
    ]);
    expect(what(2)).toBe("bandeira");
  });

  it("T-MOB-S1007 sinks the pressed cell, or what a pressed number would open", async () => {
    await open();
    await touch(DOWN, 40);
    expect(sunk()).toEqual([40]);
    await touch(CANCEL, 40);
    expect(sunk()).toEqual([]);

    await tap(0);
    await touch(DOWN, 12);
    expect(sunk()).toEqual([2, 3, 4]);
    await wait(350);
    expect(sunk()).toEqual([]);
    await touch(UP, 12);
    await hold(2);
    await touch(DOWN, 12);
    expect(sunk()).toEqual([3, 4]);
    await touch(UP, 12);
    expect(what(3)).toBe("fechada");

    await press(tapCopy.flag);
    await touch(DOWN, 3);
    expect(sunk()).toEqual([]);
    await touch(UP, 3);
    await touch(DOWN, 12);
    expect(sunk()).toEqual([4]);
  });

  it("T-MOB-S1008 a tap on a number with its flags in place opens the rest", async () => {
    await open();
    await tap(0);
    await hold(2);
    await tap(12);
    expect(what(3)).toBe("fechada");
    await hold(4);
    await tap(12);
    expect(what(3)).toBe("2 minas em volta");
  });

  it("T-MOB-S1009 Abrir | Bandeira turns a tap into a flag, and an open number still opens", async () => {
    await open();
    const pressed = () =>
      [tapCopy.open, tapCopy.flag].map(
        (name) =>
          (
            screen.getByLabelText(name).props.accessibilityState as {
              checked: boolean;
            }
          ).checked,
      );
    expect(pressed()).toEqual([true, false]);
    await tap(0);
    await press(tapCopy.flag);
    expect(pressed()).toEqual([false, true]);
    await tap(2);
    await tap(4);
    expect([2, 4].map(what)).toEqual(["bandeira", "bandeira"]);
    await tap(12);
    expect(what(3)).toBe("2 minas em volta");
    await tap(2);
    expect(what(2)).toBe("fechada");
    await hold(2);
    expect(what(2)).toBe("bandeira");
  });

  it.each([
    [false, ["bandeira", "fechada", "bandeira"]],
    [true, ["bandeira", "interrogação", "fechada"]],
  ])("T-MOB-S1010 with Marcas (?) %s a hold cycles %j", async (on, cycle) => {
    await open(questions(on));
    for (const mark of cycle) {
      await hold(40);
      expect(what(40)).toBe(mark);
    }
  });

  it("T-MOB-S1011 a reader is offered the next mark alone, and repeating one changes nothing", async () => {
    await open(questions(true));
    const offered = () => cell(2).props.accessibilityActions as unknown;
    const run = (actionName: string) =>
      fireEvent(cell(2), "accessibilityAction", {
        nativeEvent: { actionName },
      });
    expect(cell(2)).toHaveProp("accessibilityRole", "button");
    for (const [name, mark] of [
      ["flag", "bandeira"],
      ["question", "interrogação"],
      ["unquestion", "fechada"],
    ] as const) {
      expect(offered()).toEqual([{ name, label: marks[name] }]);
      await run(name);
      await run(name);
      expect(what(2)).toBe(mark);
    }
    await act(() => {
      writeSettings({ ...readSettings(), ...questions(false) });
    });
    await run("flag");
    expect(offered()).toEqual([{ name: "unflag", label: "tirar bandeira" }]);

    await fireEvent(cell(0), "accessibilityTap");
    expect(what(0)).toBe("vazia");
    expect(cell(0)).toHaveProp("accessibilityActions", []);
    expect(cell(12)).toHaveProp("accessibilityActions", []);
  });

  it("T-MOB-S1012 a reader's double tap does what the switch says, and the cell is spoken again", async () => {
    await open();
    const spoken = () => announce.mock.calls.flat();
    await tap(0);
    await hold(2);
    expect(spoken()).toEqual([]);
    await fireEvent(cell(12), "accessibilityTap");
    await fireEvent(cell(12), "accessibilityTap");
    await press(tapCopy.flag);
    await fireEvent(cell(4), "accessibilityTap");
    await fireEvent(cell(2), "accessibilityAction", {
      nativeEvent: { actionName: "unflag" },
    });
    expect(spoken()).toEqual([
      "linha 2, coluna 4: 2 minas em volta",
      "linha 2, coluna 4: 2 minas em volta",
      "linha 1, coluna 5: bandeira",
      "linha 1, coluna 3: fechada",
    ]);

    // The next field has a cell in the same place, and nobody touched it.
    await fireEvent(cell(12), "accessibilityTap");
    announce.mockClear();
    await press(levelChip("intermediate"));
    expect(spoken()).toEqual([]);
  });

  it("T-MOB-S1029 a new game of the same size is another board, and says nothing", async () => {
    let seed = PARTIDA_CAMPO_MINADO.pickSeed();
    await render(<MinesweeperFreeScreen deps={{ pickSeed: () => seed++ }} />);
    await layout();
    await fireEvent(cell(0), "accessibilityTap");
    announce.mockClear();
    const reset = () => screen.getByRole("button", { name: RESET.label });
    await fireEvent.press(reset());
    await fireEvent.press(reset());
    expect(what(0)).toBe("fechada");
    expect(announce).not.toHaveBeenCalled();
  });

  it("T-MOB-S1028 a reader hears how the game ended", async () => {
    const spoken = () => announce.mock.calls.flat();
    await open();
    await fireEvent(cell(0), "accessibilityTap");
    await fireEvent(cell(2), "accessibilityTap");
    expect(spoken()).toEqual(["linha 1, coluna 1: vazia", "Não deu!"]);

    await fireEvent.press(screen.getByText(solved.again.minesweeper));
    await layout();
    announce.mockClear();
    for (const at of [0, 3, 80]) {
      await fireEvent(cell(at), "accessibilityTap");
    }
    await wait(1200);
    await wait(1000);
    expect(spoken()).toEqual([
      "linha 1, coluna 1: vazia",
      "linha 1, coluna 4: 2 minas em volta",
      "linha 9, coluna 9: 3 minas em volta",
      "Resolvido!",
    ]);
  });

  it("T-MOB-S1013 feels a move, a mine and a win, and nothing for a new deal", async () => {
    const felt = () => {
      const kinds = jest.mocked(feel).mock.calls.flat();
      jest.mocked(feel).mockClear();
      return kinds;
    };
    await open();
    expect(felt()).toEqual([]);
    await hold(2);
    await tap(0);
    expect(felt()).toEqual(["tick", "tick"]);
    await tap(0);
    await tap(2);
    await wait(1000);
    expect(felt()).toEqual([]);
    await press(levelChip("intermediate"));
    await press(levelChip("beginner"));
    expect(felt()).toEqual([]);
    await tap(0);
    await tap(2);
    expect(felt()).toEqual(["tick", "wrong"]);
    await fireEvent.press(screen.getByText(solved.again.minesweeper));
    await layout();
    expect(felt()).toEqual([]);
    for (const at of [0, 3, 80]) {
      await tap(at);
    }
    expect(felt()).toEqual(["tick", "tick", "won"]);
  });

  it("T-MOB-S1014 a clock tick renders no cell, and a move only the cells it changes", async () => {
    await open();
    const rendered = () => {
      const { calls } = jest.mocked(minesweeperCellLabel).mock;
      const cells = calls.map(([row, column]) => (row - 1) * 9 + column - 1);
      jest.mocked(minesweeperCellLabel).mockClear();
      return [...new Set(cells)].sort((a, b) => a - b);
    };
    await tap(0);
    rendered();
    jest.mocked(Raised).mockClear();
    await wait(1000);
    expect(timer()).toHaveTextContent("00:01");
    expect(rendered()).toEqual([]);
    // The board's card. The chips, the buttons and the switch draw one too.
    expect(Raised).toHaveBeenCalledTimes(1);

    await touch(DOWN, 3);
    expect(rendered()).toEqual([3]);
    await touch(UP, 3);
    expect(what(3)).toBe("2 minas em volta");
    expect(rendered()).toEqual([3]);
    await touch(DOWN, 12);
    expect(rendered()).toEqual([2, 4]);
    await touch(UP, 12);
    expect(rendered()).toEqual([2, 4]);
    await hold(80);
    expect(rendered()).toEqual([80]);
  });

  it("T-MOB-S1015 deals each level at its size, Especialista on its side", async () => {
    await open();
    const scrolls = () =>
      screen.getByTestId("board-scroll").props.scrollEnabled as boolean;
    const card = () => flat(screen.getByTestId("board-card").props.style).width;
    expect([card(), scrolls()]).toEqual([352, false]);
    expect(screen.queryByText(custom.play)).toBeNull();

    // A new size starts from the left, not where the last board was scrolled.
    const scroll = screen.getByTestId("board-scroll");
    await press(levelChip("intermediate"));
    expect(screen.getByTestId("board-scroll")).not.toBe(scroll);
    expect(screen.getAllByTestId(/^cell-/)).toHaveLength(256);
    expect(screen.getByText(progressShort(40))).toBeOnTheScreen();
    expect([card(), scrolls()]).toEqual([436, true]);

    await press(levelChip("expert"));
    expect(screen.getAllByTestId(/^cell-/)).toHaveLength(480);
    expect(screen.getByText(progressShort(99))).toBeOnTheScreen();
    expect([1, 30, 479].map(label)).toEqual([
      "linha 2, coluna 1: fechada",
      "linha 1, coluna 2: fechada",
      "linha 30, coluna 16: fechada",
    ]);
    grid = minefieldGrid(expert, true, gridWidth(436));
    await hold(30);
    expect(what(30)).toBe("bandeira");
    await tap(15);
    const { open: opened } = expertFrom15();
    expect(opened.map((_open, at) => what(at) !== "fechada")).toEqual(
      opened.map((shown, at) => shown || at === 30),
    );
  });

  it("T-MOB-S1760 shades only the side with more field, following the scroll", async () => {
    await open();
    const edges = () =>
      (["left", "right"] as const).filter(
        (side) => screen.queryByTestId(`board-edge-${side}`) !== null,
      );
    expect(edges()).toEqual([]);

    await press(levelChip("expert"));
    expect(edges()).toEqual(["right"]);
    await fireEvent(screen.getByTestId("board-band"), "layout", {
      nativeEvent: { layout: { y: 12, height: 300 } },
    });
    expect(
      flat(screen.getByTestId("board-edge-right").props.style),
    ).toMatchObject({ top: 12, height: 300 });
    // A 436 dp card in a 358 dp well.
    for (const [x, seen] of [
      [40, ["left", "right"]],
      [78, ["left"]],
      [0, ["right"]],
    ] as const) {
      await fireEvent.scroll(screen.getByTestId("board-scroll"), {
        nativeEvent: { contentOffset: { x, y: 0 } },
      });
      expect(edges()).toEqual(seen);
    }
    expect(
      flat(screen.getByTestId("board-edge-right").props.style),
    ).toMatchObject({ position: "absolute", right: 0, pointerEvents: "none" });
  });

  it.each([
    [320, [2, 2]],
    [559, [2, 2]],
    [560, [4]],
  ])(
    "T-MOB-S1761 the four sizes never leave one alone (%s dp wide)",
    async (width, expected) => {
      Dimensions.set({ window: { ...window, width } });
      await open();
      const rows = screen
        .getAllByTestId("chip-row")
        .map((row) => within(row).getAllByRole("radio").length);
      expect(rows).toEqual(expected);
    },
  );

  it("T-MOB-S1016 Personalizado deals the size typed, inside Windows' limits, and keeps it", async () => {
    const dismiss = jest.spyOn(Keyboard, "dismiss");
    await open();
    await press(levels.customAria);
    expect(screen.getAllByTestId(/^cell-/)).toHaveLength(81);
    const field = (name: string, range: string) =>
      screen.getByLabelText(`${name}, ${range}`);
    const rows = field("Linhas", "9 a 24");
    expect(rows).toHaveProp("value", "9");
    expect(rows).toHaveProp("keyboardType", "number-pad");
    expect(rows).toHaveProp("selectTextOnFocus", true);
    expect(flat(rows.props.style)).toEqual({
      width: 128,
      minHeight: 44,
      paddingVertical: 0,
      paddingHorizontal: 8,
      backgroundColor: light.paperCard,
      borderWidth: 1,
      borderColor: light.line,
      borderRadius: 6,
      fontFamily: "InstrumentSans-600",
      fontSize: 16,
      fontVariant: ["tabular-nums"],
      textAlign: "center",
      color: light.ink,
    });
    const column = rows.parent!;
    const form = column.parent!;
    const caption = (text: string) =>
      flat(within(form).getByText(text, hidden).props.style);
    for (const [name, range] of [
      ["Linhas", "9 a 24"],
      ["Colunas", "9 a 30"],
      ["Minas", "10 a 64"],
    ] as const) {
      expect(caption(name)).toMatchObject({
        fontFamily: "InstrumentSans-600",
        fontSize: 11,
        lineHeight: 13,
        textTransform: "uppercase",
        color: light.ink2,
      });
      expect(caption(range)).toMatchObject({
        fontFamily: "InstrumentSans-400",
        fontSize: 12,
        fontVariant: ["tabular-nums"],
        color: light.ink2,
      });
    }
    expect(flat(column.props.style)).toEqual({ alignItems: "center", gap: 4 });
    expect(flat(form.props.style)).toEqual({
      flexDirection: "row",
      flexWrap: "wrap",
      alignItems: "flex-start",
      justifyContent: "center",
      rowGap: 8,
      columnGap: 12,
      marginBottom: 16,
    });
    // Under the label's line and its gap, so it stands level with the inputs.
    const [play] = form.children.slice(-1) as (typeof column)[];
    expect(within(play!).getByText("Jogar")).toBeOnTheScreen();
    expect(flat(play!.props.style)).toEqual({ marginTop: 2 * 13 + 4 });
    const edge = () => flat(rows.props.style).borderColor;
    expect(edge()).toBe(light.line);
    await fireEvent(rows, "focus");
    expect(edge()).toBe(light.ink);
    await fireEvent(rows, "blur");
    expect(edge()).toBe(light.line);

    await fireEvent.changeText(rows, "12");
    await fireEvent.changeText(field("Colunas", "9 a 30"), "20");
    await fireEvent.changeText(field("Minas", "10 a 209"), "30");
    expect(screen.getAllByTestId(/^cell-/)).toHaveLength(81);
    await fireEvent.press(screen.getByText(custom.play));
    expect(dismiss).toHaveBeenCalled();
    expect(screen.getAllByTestId(/^cell-/)).toHaveLength(240);
    expect(screen.getByText(progressShort(30))).toBeOnTheScreen();
    expect(screen.getByTestId("board-scroll")).toHaveProp(
      "scrollEnabled",
      true,
    );
    expect(label(20)).toBe("linha 2, coluna 1: fechada");
    expect(readCustomSize()).toEqual({ rows: 12, columns: 20, mines: 30 });

    await fireEvent.changeText(rows, "99");
    await fireEvent(rows, "submitEditing");
    expect(rows).toHaveProp("value", "24");
    expect(screen.getAllByTestId(/^cell-/)).toHaveLength(480);

    await press(levelChip("beginner"));
    expect(screen.queryByText(custom.play)).toBeNull();
    await press(levels.customAria);
    expect(screen.getAllByTestId(/^cell-/)).toHaveLength(480);
    const fields = [
      field("Linhas", "9 a 24"),
      field("Colunas", "9 a 30"),
      field("Minas", "10 a 437"),
    ];
    expect(fields.map(({ props }) => props.value as string)).toEqual([
      "24",
      "20",
      "30",
    ]);

    // As wide as Especialista, but never turned.
    await fireEvent.changeText(fields[1]!, "30");
    await fireEvent.press(screen.getByText(custom.play));
    expect(screen.getAllByTestId(/^cell-/)).toHaveLength(720);
    expect(label(1)).toBe("linha 1, coluna 2: fechada");
  });

  it("T-MOB-S1017 a win glows out from the last cell, then shows the field, the time and the record", async () => {
    await open();
    await tap(0);
    await wait(3000);
    await tap(3);
    await tap(80);
    const spark = (at: number) =>
      flat(within(cell(at)).getByTestId("glow", hidden).props.style);
    expect(screen.getAllByTestId("glow", hidden)).toHaveLength(81);
    expect(spark(80)).toMatchObject({
      position: "absolute",
      top: 0,
      right: 0,
      bottom: 0,
      left: 0,
      animationDelay: 0,
      animationDuration: 500,
      animationName: { "40%": { opacity: 1 } },
      backgroundColor: light.accentMinesweeper,
      opacity: 0,
    });
    expect(spark(0).animationDelay).toBe(700);
    expect(flat(within(cell(80)).getByText("3").props.style)).toMatchObject({
      animationName: { "40%": { color: light.paperDesk } },
      animationDelay: 0,
    });

    await wait(1200);
    expect(screen.getByText(solved.stamp)).toBeOnTheScreen();
    const field = screen.getByRole("image");
    expect(field).toHaveProp("accessibilityLabel", "campo minado resolvido");
    expect(within(field).getAllByTestId("flag", hidden)).toHaveLength(10);
    // 28 dp a cell, less the frame: 26.9, with type at 0.7 of it.
    const [corner] = within(field).getAllByText("3", hidden);
    expect(flat(corner!.props.style).fontSize).toBeCloseTo(18.82, 1);
    expect(timer()).toHaveTextContent("00:03");
    const record = screen.getByText(best.isNew);
    expect(flat(record.props.style)).toMatchObject({
      fontFamily: "Fraunces-550i-20",
      fontSize: 20,
      color: light.ink,
    });
    expect(flat(record.parent!.props.style)).toMatchObject({
      borderBottomWidth: 2,
      borderBottomColor: light.accentMinesweeper,
    });
    expect(readBestTime("beginner")).toBe(3);

    await fireEvent.press(screen.getByText(solved.again.minesweeper));
    await layout();
    expect(timer()).toHaveTextContent("00:00");
    await tap(0);
    await wait(5000);
    await tap(3);
    await tap(80);
    await wait(1200);
    const line = screen.getByText(best.line("00:03"));
    expect(flat(line.props.style)).toMatchObject({
      fontFamily: "InstrumentSans-400",
      fontSize: 14,
      lineHeight: 21,
      fontVariant: ["tabular-nums"],
      color: light.ink2,
    });
    expect(flat(line.parent!.props.style)).toEqual({
      alignItems: "center",
      gap: 12,
    });
    expect(flat(timer().props.style)).toMatchObject({
      fontFamily: "InstrumentSans-500",
      fontSize: 20,
      lineHeight: 24,
      fontVariant: ["tabular-nums"],
      color: light.ink,
    });
    expect(readBestTime("beginner")).toBe(3);
  });

  it("T-MOB-S1018 a loss shows the mines at once, with the time even when the clock is hidden", async () => {
    saveBestTime("beginner", 42);
    await open({ showClock: false });
    await hold(70);
    await tap(0);
    expect(screen.queryByRole("timer")).toBeNull();
    await wait(2000);
    await tap(2);
    expect(screen.queryByTestId("glow", hidden)).toBeNull();
    expect(screen.getByText(solved.lostStamp)).toBeOnTheScreen();
    expect(
      screen.getByText(`Modo livre · Campo Minado · ${levels.beginner}`),
    ).toBeOnTheScreen();
    const field = screen.getByRole("image");
    expect(field).toHaveProp(
      "accessibilityLabel",
      "campo minado, com as minas à vista",
    );
    expect(within(field).getAllByTestId("mine", hidden)).toHaveLength(9);
    expect(timer()).toHaveTextContent("00:02");
    expect(screen.getByText(best.line("00:42"))).toBeOnTheScreen();
  });

  it("T-MOB-S1019 Especialista's finished field stays on its side, and a custom game keeps no time", async () => {
    saveCustomSize({ rows: 9, columns: 9, mines: 10 });
    await open();
    await press(levels.customAria);
    for (const at of [0, 3, 80]) {
      await tap(at);
    }
    await wait(1200);
    expect(screen.getByText(solved.stamp)).toBeOnTheScreen();
    expect(screen.queryByText(best.isNew)).toBeNull();
    expect(screen.queryByText(/^Melhor tempo/)).toBeNull();
    await fireEvent.press(screen.getByText(solved.again.minesweeper));
    await layout();

    await press(levelChip("expert"));
    grid = minefieldGrid(expert, true, gridWidth(436));
    await tap(15);
    await act(() => {
      Dimensions.set({ window: { ...window, width: 390 } });
    });
    await tap(expertFrom15().field!.mines.indexOf(true));
    const [drawn] = screen.getByRole("image").children as [
      ReturnType<typeof cell>,
    ];
    // What the card has inside at 390 dp, less the frame.
    expect(flat(drawn.props.style).width).toBe(290);
    const faces = screen
      .getByRole("image")
      .queryAll((view) => flat(view.props.style).position === "absolute");
    expect(faces).toHaveLength(480);
    const [first, second] = faces.map((view) => flat(view.props.style));
    expect(second!.left).toBe(first!.left);
    expect(second!.top).toBeGreaterThan(first!.top as number);
  });

  it("T-MOB-S1020 a scroll of the page or of the board opens and marks nothing", async () => {
    await open();
    await press(levelChip("intermediate"));
    grid = minefieldGrid(intermediate, false, gridWidth(436));
    // `fireEvent` would climb to the desk's handler if the board's were gone.
    const scroll = (view: string, event: string) =>
      act(() => {
        (screen.getByTestId(view).props[event] as () => void)();
      });
    for (const [view, event] of [
      ["desk", "onScrollBeginDrag"],
      ["board-scroll", "onScrollBeginDrag"],
      ["board-scroll", "onMomentumScrollEnd"],
    ] as const) {
      await touch(DOWN, 0);
      await scroll(view, event);
      await touch(UP, 0);
      await touch(DOWN, 0);
      await scroll(view, event);
      await wait(350);
      await touch(UP, 0);
      expect(what(0)).toBe("fechada");
    }
    await tap(0);
    expect(what(0)).toBe("vazia");
  });

  it("T-MOB-S1021 Novo jogo waits for a first open, and asks before it deals", async () => {
    await open();
    const reset = () => screen.getByRole("button", { name: RESET.label });
    expect(reset()).toBeDisabled();
    await tap(0);
    await fireEvent.press(reset());
    expect(screen.getByText(RESET.question)).toBeOnTheScreen();
    await fireEvent.press(reset());
    expect(what(0)).toBe("fechada");
    expect(reset()).toBeDisabled();
    expect(screen.queryByText(messages.play.hint.short)).toBeNull();
    expect(screen.queryByLabelText(messages.play.undo)).toBeNull();
  });

  it("T-MOB-S1022 offers the clock and Marcas (?) in the settings, and rules that speak of fingers", async () => {
    await open();
    const { flags, dialog } = messages.settings.games;
    await fireEvent.press(screen.getByText(dialog.trigger));
    for (const name of [flags.showClock.label, flags.questionMarks.label]) {
      expect(screen.getByRole("switch", { name })).toBeOnTheScreen();
    }
    expect(
      screen.queryByRole("switch", { name: flags.mistakeLimit.label }),
    ).toBeNull();
    await fireEvent(screen.getByTestId("settings-modal"), "requestClose");
    await press(messages.play.rulesAria);
    expect(screen.getByText(copy.minesweeper.rules)).toBeOnTheScreen();
    expect(copy.minesweeper.rules).not.toMatch(/mouse|teclado/i);
  });

  it("T-MOB-S1023 lays the field on its card, with a line between cells and room for the shadow", async () => {
    await open();
    expect(styleById("board-well")).toEqual({
      flex: 1,
      alignSelf: "stretch",
      minHeight: 9 * 25 + 42,
    });
    const field = screen.getByTestId("minefield");
    expect(flat(field.props.style)).toMatchObject({ width: 316, height: 316 });
    expect(flat(field.parent!.props.style)).toMatchObject({
      padding: 1,
      backgroundColor: light.line,
    });
    const card = within(screen.getByTestId("board-card"));
    expect(flat(card.getByTestId("raised-face").props.style)).toMatchObject({
      padding: 16,
      borderWidth: 1,
      borderColor: light.line,
      backgroundColor: light.paperCard,
    });
    expect(flat(card.getByTestId("raised-shadow").props.style)).toMatchObject({
      right: -5,
      bottom: -5,
      backgroundColor: accentTint(light, "minesweeper", 0.2),
    });
    const scroll = screen.getByTestId("board-scroll").props;
    expect(scroll.horizontal).toBe(true);
    expect(flat(scroll.style)).toMatchObject({
      position: "absolute",
      top: 0,
      right: 0,
      bottom: 0,
      left: 0,
    });
    expect(flat(scroll.contentContainerStyle)).toMatchObject({
      flexGrow: 1,
      alignItems: "center",
      justifyContent: "center",
      paddingRight: 6,
      paddingBottom: 6,
    });
    // A card that fits without its shadow scrolls too.
    for (const [width, scrolls] of [
      [266, true],
      [267, false],
      [358, false],
    ] as const) {
      await layout(width);
      expect(screen.getByTestId("board-scroll")).toHaveProp(
        "scrollEnabled",
        scrolls,
      );
    }
    const width = NINE.cells[1]!.left - NINE.cells[0]!.left;
    expect(styleOf(1)).toMatchObject({ left: width, top: 0, width: width - 1 });
    expect(flat(within(cell(0)).queryByText("1")?.props.style)).toEqual({});
    await tap(0);
    const digit = within(cell(1)).getByText("1");
    expect(flat(digit.props.style).fontSize).toBeCloseTo(0.6 * (width - 1));
    await layout(700, 900);
    expect(styleOf(1).width).toBeGreaterThan(41);
    const largest = within(cell(1)).getByText("1");
    expect(flat(largest.props.style).fontSize).toBe(24);
  });

  it("T-MOB-S1024 draws the switch 56 by 44, filled and inked for the one that is on", async () => {
    await open();
    const segment = (name: string) => screen.getByLabelText(name);
    const face = (name: string) =>
      flat(within(segment(name)).getByTestId("raised-face").props.style);
    const shadow = (name: string) =>
      within(segment(name))
        .queryAllByTestId("raised-shadow")
        .map((view) => flat(view.props.style));
    const ink = (name: string) =>
      segment(name)
        .queryAll((node) => painted(node.props.stroke) !== null)
        .map((node) => painted(node.props.stroke));
    const [on, off] = [light.paperDesk, light.accentMinesweeper].map((color) =>
      processColor(color),
    );
    for (const [active, idle] of [
      [tapCopy.open, tapCopy.flag],
      [tapCopy.flag, tapCopy.open],
    ] as const) {
      await press(active);
      expect(face(active)).toMatchObject({
        width: 56,
        height: 44,
        backgroundColor: light.accentMinesweeper,
      });
      expect(face(idle).backgroundColor).toBeUndefined();
      expect(shadow(active)).toMatchObject([
        {
          right: -3,
          bottom: -3,
          backgroundColor: accentTint(light, "minesweeper", 0.22),
        },
      ]);
      expect(shadow(idle)).toEqual([]);
      expect(ink(active)).toEqual([on]);
      expect(ink(idle)).toEqual([off]);
    }
    expect(
      within(segment(tapCopy.flag)).getByTestId("flag").props,
    ).toMatchObject({ width: 24, height: 24 });
    const squares = segment(tapCopy.open)
      .queryAll((node) => "x" in node.props)
      .map(({ props }): unknown[] => [
        props.x,
        props.y,
        props.width,
        props.height,
      ]);
    expect(squares).toEqual([
      [4.5, 4.5, 15, 15],
      [9, 9, 6, 6],
    ]);
    const tray = segment(tapCopy.open).parent!;
    expect(flat(tray.props.style)).toEqual({
      flexDirection: "row",
      alignSelf: "center",
      gap: 4,
      padding: 4,
      borderWidth: 1.5,
      borderColor: light.line,
      borderRadius: 6,
      backgroundColor: light.paperTint,
    });
    expect(flat(tray.parent!.props.style)).toEqual({ marginTop: 16 });
  });

  it("T-MOB-S1025 the fields the device flows play have the cells they name", async () => {
    await open();
    await press(levelChip("intermediate"));
    grid = minefieldGrid(intermediate, false, gridWidth(436));
    await tap(19);
    await hold(17);
    await hold(65);
    expect([17, 65].map(what)).toEqual(["bandeira", "bandeira"]);
    expect(what(19)).toBe("vazia");

    await press(levelChip("expert"));
    grid = minefieldGrid(expert, true, gridWidth(436));
    await tap(240);
    expect(label(240)).toBe("linha 1, coluna 9: vazia");

    saveCustomSize({ rows: 12, columns: 20, mines: 30 });
    await press(levels.customAria);
    grid = minefieldGrid({ rows: 12, columns: 20 }, false, gridWidth(536));
    await tap(19);
    expect(label(19)).toMatch(/^linha 1, coluna 20: (vazia|.* em volta)$/);
  });
});
