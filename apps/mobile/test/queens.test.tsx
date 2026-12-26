import { generateQueens, solveQueens } from "@miolos/games/queens";
import { LEVEL_WEEKDAYS } from "@miolos/play/free-play/catalog";
import { messages } from "@miolos/play/i18n";
import { installPlatform } from "@miolos/play/platform";
import { queensCellLabel } from "@miolos/play/queens/cell-view";
import { fadedCells, reachedCells } from "@miolos/play/queens/shading";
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
import { StyleSheet, useColorScheme, type ViewStyle } from "react-native";
import type { PanGesture } from "react-native-gesture-handler";

import { PARTIDA_RAINHAS, PartidaRainhas } from "../src/dev/partida-rainhas";
import { QueensFreeScreen } from "../src/free-play/queens-free-screen";
import { nativePlatform } from "../src/platform/native-platform";
import { feel } from "../src/play/haptics";
import { squareGrid } from "../src/play/square-grid";
import { accentTint, alpha } from "../src/theme";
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
jest.mock("@miolos/play/queens/cell-view", () => {
  const actual = jest.requireActual<
    typeof import("@miolos/play/queens/cell-view")
  >("@miolos/play/queens/cell-view");
  return { ...actual, queensCellLabel: jest.fn(actual.queensCellLabel) };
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

const SEED = PARTIDA_RAINHAS.pickSeed();
const puzzle = generateQueens({ seed: SEED, weekday: LEVEL_WEEKDAYS.medio });
const queens = solveQueens(puzzle)!.flatMap((mark, at) =>
  mark === 1 ? [at] : [],
);
const { play } = messages.games.queens;
const generate = jest.fn(generateQueens);
const deps = { generate, pickSeed: () => SEED };
const all = [...puzzle.regions.keys()];

// The side the board has in a 358 by 602.5 well: card 358, grid 336.
const grid = squareGrid(8, 0, 336);

function touch(eventType: number, index: number) {
  const { left, top } = grid.boxOf(index);
  return sendTouch(mockGesture, eventType, { x: left + 5, y: top + 5 });
}
async function tap(index: number) {
  await touch(DOWN, index);
  await touch(UP, index);
}
async function crown(index: number) {
  await tap(index);
  await tap(index);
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
const mark = (index: number) =>
  /: (vazia|marcada|rainha)/.exec(label(index))![1];
const marked = (what: string) => all.filter((at) => mark(at) === what);
const ring = (index: number) => {
  const found = within(cell(index)).queryByTestId("ring", hidden);
  return found && flat(found.props.style);
};
const tinted = (color: string) =>
  all.filter(
    (at) =>
      cell(at).queryAll(
        (view) => flat(view.props.style).backgroundColor === color,
      ).length > 0,
  );
const reachColor = accentTint(light, "queens", 0.08);
const spotColor = accentTint(light, "queens", 0.16);
const washColor = alpha(light.paperCard, 0.4);
const press = (name: string | RegExp) =>
  fireEvent.press(screen.getByLabelText(name));

async function layout() {
  await fireEvent(screen.getByTestId("board-well"), "layout", {
    nativeEvent: { layout: { width: 358, height: 602.5 } },
  });
}

async function open(
  own: Partial<Settings["games"]["queens"]> = {},
  shared: Partial<Settings> = {},
) {
  const settings = settingsFrom(null);
  writeSettings({
    ...settings,
    ...shared,
    games: {
      ...settings.games,
      queens: { ...settings.games.queens, ...own },
    },
  });
  await render(<QueensFreeScreen deps={deps} />);
  await screen.findByText(play.progressShort(8, 0, 8));
  await layout();
}

beforeEach(() => {
  jest.clearAllMocks();
});

describe("free Rainhas", () => {
  it("T-MOB-S720 cycles a tapped cell: crossed, queen, undecided, each with its own drawing", async () => {
    await open();
    const drawn = () =>
      ["cross", "queen"].map(
        (glyph) => within(cell(0)).queryAllByTestId(glyph, hidden).length,
      );
    await tap(0);
    expect(mark(0)).toBe("marcada");
    expect(drawn()).toEqual([2, 0]);
    expect(screen.getByTestId("caret-0")).toBeOnTheScreen();
    await tap(0);
    expect(mark(0)).toBe("rainha");
    expect(drawn()).toEqual([0, 1]);
    expect(screen.getByText(play.progressShort(8, 1, 8))).toBeOnTheScreen();
    await tap(0);
    expect(mark(0)).toBe("vazia");
    expect(drawn()).toEqual([0, 0]);
    expect(feel).toHaveBeenCalledTimes(3);
  });

  it("T-MOB-S721 a drag marks the cells it enters, and keeps a queen and an earlier mark", async () => {
    await open();
    await crown(2);
    await tap(3);
    await stroke([0, 1, 2, 3, 4]);
    expect(marked("marcada")).toEqual([0, 1, 3, 4]);
    expect(marked("rainha")).toEqual([2]);
    expect(screen.getByTestId("caret-4")).toBeOnTheScreen();

    await press(messages.play.undo);
    expect(marked("marcada")).toEqual([3]);
    await press(messages.play.redo);
    expect(marked("marcada")).toEqual([0, 1, 3, 4]);
  });

  it("T-MOB-S722 rings and names the queens that break a rule, over the hint's ring", async () => {
    await open();
    await press(/^Usar dica/);
    const [hinted] = marked("rainha");
    expect(ring(hinted!)).toMatchObject({
      borderWidth: 2,
      borderColor: light.accentQueens,
    });
    const row = Math.floor(hinted! / 8) * 8;
    const rival = hinted! % 8 < 4 ? row + 7 : row;
    await crown(rival);
    for (const at of [hinted!, rival]) {
      expect(label(at)).toContain(", em conflito");
      expect(ring(at)).toMatchObject({
        borderWidth: 3,
        borderColor: light.accentApp,
      });
    }
  });

  it("T-MOB-S723 tints the selected cell's lines and washes what a queen holds", async () => {
    await open();
    await crown(2);
    await tap(40);
    const entries = all.map((at) => (at === 2 ? 1 : at === 40 ? 0 : null));
    const sorted = (cells: ReadonlySet<number>) =>
      [...cells].sort((a, b) => a - b);
    expect(tinted(washColor)).toEqual(sorted(fadedCells(puzzle, entries)));
    expect(tinted(reachColor)).toEqual(
      sorted(reachedCells(puzzle, 40, entries)),
    );
  });

  it("T-MOB-S723a draws neither when their settings are off", async () => {
    await open({ highlightRegion: false, fadeQueenLines: false });
    await crown(2);
    expect(tinted(washColor)).toEqual([]);
    expect(tinted(reachColor)).toEqual([]);
  });

  it("T-MOB-S724 marks for the player when asked, and takes the marks back with the queen", async () => {
    await open({ autoCross: true });
    await crown(2);
    expect(marked("marcada")).toEqual(
      expect.arrayContaining([0, 1, 3, 4, 5, 6, 7, 10, 58]),
    );
    await tap(2);
    expect(marked("marcada")).toEqual([]);

    await press(messages.play.undo);
    expect(marked("marcada").length).toBeGreaterThan(8);
  });

  it("T-MOB-S725 explains a hint, and its spotlight replaces the other tints", async () => {
    await open();
    await tap(0);
    await press(/^Usar dica/);
    expect(screen.getByTestId("hint-card", hidden)).toBeOnTheScreen();
    const lit = tinted(spotColor);
    expect(lit.length).toBeGreaterThan(0);
    expect(tinted(reachColor)).toEqual([]);
    expect(tinted(washColor).filter((at) => lit.includes(at))).toEqual([]);
  });

  it("T-MOB-S726 freezes at the third misplaced queen", async () => {
    await open({ fadeQueenLines: false }, { mistakeLimit: true });
    // A tap's queen counts once the player moves on, so the fourth tap ends it.
    for (const at of [0, 20, 63]) {
      expect(queens).not.toContain(at);
      await crown(at);
    }
    await tap(8);
    expect(
      screen.getByLabelText(messages.play.mistakes.frozen),
    ).toBeOnTheScreen();
    expect(screen.getAllByTestId("wrong-mark", hidden)).toHaveLength(3);
    await tap(8);
    expect(mark(8)).toBe("vazia");
  });

  it("T-MOB-S727 plays through labels and actions, which never toggle", async () => {
    await open();
    const run = (actionName: string) =>
      fireEvent(cell(9), "accessibilityAction", {
        nativeEvent: { actionName },
      });
    expect(cell(9).props.accessibilityActions).toEqual([
      { name: "queen", label: "pôr rainha" },
      { name: "cross", label: "marcar" },
      { name: "erase", label: "apagar" },
    ]);
    for (const [action, value] of [
      ["queen", "rainha"],
      ["cross", "marcada"],
      ["erase", "vazia"],
    ] as const) {
      await run(action);
      await run(action);
      expect(mark(9)).toBe(value);
    }
    await fireEvent(cell(9), "accessibilityTap");
    expect(mark(9)).toBe("marcada");
  });

  it("T-MOB-S728 re-renders only the painted cell, and none of the frame's fixed parts, from the second cell on", async () => {
    await open();
    await touch(DOWN, 0);
    await touch(MOVE, 1);
    jest.mocked(queensCellLabel).mockClear();
    jest.mocked(BackLink).mockClear();
    jest.mocked(Raised).mockClear();

    await touch(MOVE, 2);
    expect(mark(2)).toBe("marcada");
    expect(
      new Set(jest.mocked(queensCellLabel).mock.calls.map(([index]) => index)),
    ).toEqual(new Set([2]));
    expect(BackLink).not.toHaveBeenCalled();
    // Every button and chip draws one too; this is the board's card.
    expect(Raised).toHaveBeenCalledTimes(1);
  });

  it.each([
    ["light", light],
    ["dark", dark],
  ] as const)(
    "T-MOB-S729 fills the regions and draws their edges on the %s theme",
    async (scheme, palette) => {
      jest.mocked(useColorScheme).mockReturnValue(scheme);
      try {
        await open();
        expect(all.map((at) => styleOf(at).backgroundColor)).toEqual(
          puzzle.regions.map(
            (region) => palette[`queensRegion${region + 1}` as "queensRegion1"],
          ),
        );
        const { ink, line } = palette;
        const edge = (at: number, side: "Left" | "Top" | "Right" | "Bottom") =>
          [`border${side}Width`, `border${side}Color`].map(
            (key) => styleOf(at)[key],
          );
        // Cell 1 starts region 2 and cell 2 goes on with it; under them, cell 9
        // is region 1 again and cell 8 never left it.
        expect([edge(1, "Left"), edge(2, "Left")]).toEqual([
          [2, ink],
          [1, line],
        ]);
        expect([edge(9, "Top"), edge(8, "Top")]).toEqual([
          [2, ink],
          [1, line],
        ]);
        expect([edge(0, "Left"), edge(0, "Top")]).toEqual([
          [2, ink],
          [2, ink],
        ]);
        expect([edge(63, "Right"), edge(63, "Bottom")]).toEqual([
          [2, ink],
          [2, ink],
        ]);
        expect(edge(0, "Right")[0]).toBe(0);
        // No light seam between two cells on the tilted card.
        expect(
          flat(screen.getByTestId("queens-grid").props.style).backgroundColor,
        ).toBe(line);
      } finally {
        jest.mocked(useColorScheme).mockReturnValue("light");
      }
    },
  );

  it("T-MOB-S730 keeps the caret 5 px inside the cell, whatever its edges", async () => {
    await open();
    for (const at of [0, 2, 63]) {
      await tap(at);
      const caret = flat(screen.getByTestId(`caret-${at}`).props.style);
      const edges = styleOf(at);
      for (const [side, width] of [
        ["left", "borderLeftWidth"],
        ["top", "borderTopWidth"],
        ["right", "borderRightWidth"],
        ["bottom", "borderBottomWidth"],
      ] as const) {
        expect((caret[side] as number) + (edges[width] as number)).toBe(5);
      }
    }
  });

  it("T-MOB-S731 glows on the solve, shows the card and deals again", async () => {
    await open();
    for (const at of queens) {
      await crown(at);
    }
    expect(feel).toHaveBeenLastCalledWith("won");
    expect(styleOf(queens.at(-1)!)).toMatchObject({ animationDelay: 0 });
    await screen.findByText(
      messages.freePlay.solved.stamp,
      {},
      { timeout: 5_000 },
    );
    await fireEvent.press(
      screen.getByText(messages.freePlay.solved.again.queens),
    );
    await screen.findByText(play.progressShort(8, 0, 8));
    expect(generate).toHaveBeenCalledTimes(2);
  });

  it.each([
    ["leve", 7],
    ["dificil", 9],
  ] as const)(
    "T-MOB-S732 deals %s on a board of side %i",
    async (level, size) => {
      await open();
      await press(messages.freePlay.level.aria(messages.freePlay.level[level]));
      await screen.findByText(play.progressShort(size, 0, size));
      await layout();
      expect(screen.getAllByTestId(/^cell-/)).toHaveLength(size * size);
      expect(generate).toHaveBeenLastCalledWith({
        seed: SEED,
        weekday: LEVEL_WEEKDAYS[level],
      });
    },
  );

  it("T-MOB-S733 shows an empty board while generating, and the error card after a failure", async () => {
    let fail = () => undefined as void;
    const waits = jest.fn(
      () =>
        new Promise<never>((_resolve, reject) => {
          fail = () => {
            reject(new Error("no worker"));
          };
        }),
    );
    const asked = async (times: number) => {
      await waitFor(() => {
        expect(waits).toHaveBeenCalledTimes(times);
      });
    };
    await render(<QueensFreeScreen deps={{ generate: waits }} />);
    await layout();
    expect(
      screen.getByText(messages.freePlay.generating, hidden),
    ).toBeOnTheScreen();
    expect(screen.queryByTestId("cell-0", hidden)).toBeNull();
    expect(screen.getAllByTestId("waiting-cell", hidden)).toHaveLength(64);

    await asked(1);
    fail();
    await screen.findByText(messages.freePlay.error.title);
    await fireEvent.press(screen.getByText(messages.freePlay.error.retry));
    await asked(2);

    await press(messages.freePlay.level.aria(messages.freePlay.level.dificil));
    await layout();
    expect(screen.getAllByTestId("waiting-cell", hidden)).toHaveLength(81);
  });

  it("T-MOB-S734 the flows' boards have the cells they name, and Leve can be finished", async () => {
    await render(<PartidaRainhas />);
    await screen.findByText(play.progressShort(8, 0, 8));
    await layout();
    expect([2, 7, 16, 23, 28, 58].map(label)).toEqual([
      "linha 1, coluna 3, região 2: vazia",
      "linha 1, coluna 8, região 4: vazia",
      "linha 3, coluna 1, região 1: vazia",
      "linha 3, coluna 8, região 4: vazia",
      "linha 4, coluna 5, região 6: vazia",
      "linha 8, coluna 3, região 1: vazia",
    ]);
    await crown(2);
    await press(/^Usar dica/);
    expect(marked("rainha")).toEqual([2, 28]);

    await press(messages.freePlay.level.aria(messages.freePlay.level.leve));
    await screen.findByText(play.progressShort(7, 0, 7));
    await layout();
    for (const at of [2, 7, 19, 24, 34, 36, 46]) {
      await fireEvent(cell(at), "accessibilityAction", {
        nativeEvent: { actionName: "queen" },
      });
    }
    await screen.findByText(
      messages.freePlay.solved.stamp,
      {},
      { timeout: 5_000 },
    );
  });
});
