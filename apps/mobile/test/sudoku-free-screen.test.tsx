import type { SudokuVariant } from "@miolos/games/sudoku";
import {
  LEVEL_WEEKDAYS,
  type FreePlayLevel,
} from "@miolos/play/free-play/catalog";
import { generateFreeSudoku } from "@miolos/play/free-play/generate-sudoku";
import { messages } from "@miolos/play/i18n";
import { installPlatform } from "@miolos/play/platform";
import {
  settingsFrom,
  writeSettings,
  type Settings,
} from "@miolos/play/settings/settings";
import { sudokuCellLabel } from "@miolos/play/sudoku/cell-view";
import { nextSudokuHint } from "@miolos/play/sudoku/hint";
import type { SudokuDigit } from "@miolos/play/sudoku/state";
import { light } from "@miolos/ui/tokens";
import {
  act,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react-native";
import { AccessibilityInfo, StyleSheet, type ViewStyle } from "react-native";
import { createWorkletRuntime, runOnRuntimeAsync } from "react-native-worklets";

import { PartidaSudoku } from "../src/dev/partida-sudoku";
import { SudokuFreeScreen } from "../src/free-play/sudoku-free-screen";
import { nativePlatform } from "../src/platform/native-platform";
import { feel } from "../src/play/haptics";
import { BackLink } from "../src/ui/back-link";
import { Raised } from "../src/ui/raised";
import {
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

const SEED = 482;
const { play } = messages.games.sudoku;
const { level: levels, sudokuVariant, variant: variants } = messages.freePlay;

type Engine = typeof generateFreeSudoku;
type Input = Parameters<Engine>[0];

const jobs: { readonly input: Input; readonly finish: () => Promise<void> }[] =
  [];
const generate = jest.fn(
  (input: Input) =>
    new Promise<ReturnType<Engine>>((resolve) => {
      jobs.push({
        input,
        finish: () =>
          act(() => {
            resolve(generateFreeSudoku(input));
          }),
      });
    }),
);
const deps = { generate, pickSeed: () => SEED };

const puzzleOf = (
  level: FreePlayLevel = "medio",
  variant: SudokuVariant = "classic",
) =>
  generateFreeSudoku({
    seeds: [SEED],
    weekday: LEVEL_WEEKDAYS[level],
    variant,
  });

const puzzle = puzzleOf();
const empty = puzzle.givens.flatMap((digit, at) => (digit === 0 ? [at] : []));
const [first, second, third, fourth] = empty as [
  number,
  number,
  number,
  number,
];
const right = (at: number) => puzzle.solution[at]!;

const key = (digit: number) => press(digitKey(digit));
const write = async (at: number, digit: number) => {
  await tap(at);
  await key(digit);
};
const waiting = () => screen.queryByText(messages.freePlay.generating);
const progress = (filled: number, level: FreePlayLevel = "medio") =>
  play.progressShort(levels[level], filled, 81);
const pickLevel = (level: FreePlayLevel) => press(levels.aria(levels[level]));
const pickVariant = async (from: SudokuVariant, to: SudokuVariant) => {
  await press(variants.triggerAria(sudokuVariant[from]));
  await press(variants.aria(sudokuVariant[to]));
};

async function job(count: number) {
  await screen.findByTestId("board-well");
  await act(async () => {
    while (jobs.length < count) {
      await new Promise((resolve) => setTimeout(resolve, 5));
    }
  });
  return jobs[count - 1]!;
}

const layout = () =>
  fireEvent(screen.getByTestId("board-well"), "layout", {
    nativeEvent: { layout: { width: 358, height: 602.5 } },
  });

async function start(patch: Partial<Settings> = {}) {
  writeSettings({ ...settingsFrom(null), ...patch });
  await render(<SudokuFreeScreen deps={deps} />);
  await layout();
}

async function open(patch?: Partial<Settings>) {
  await start(patch);
  await (await job(1)).finish();
  await layout();
}

beforeEach(() => {
  jest.clearAllMocks();
  jobs.length = 0;
});

describe("free Sudoku", () => {
  it("T-MOB-S691 plays from the wait to the card, and deals again", async () => {
    await start();
    expect(waiting()).toBeOnTheScreen();
    expect(screen.getByTestId("board-lines", hidden)).toBeOnTheScreen();
    expect(screen.queryByTestId("cell-0", hidden)).toBeNull();
    const { input, finish } = await job(1);
    expect(input).toEqual({
      seeds: [SEED, SEED, SEED],
      weekday: LEVEL_WEEKDAYS.medio,
      variant: "classic",
    });
    await finish();
    await layout();
    expect(waiting()).toBeNull();
    expect(screen.getByText(progress(81 - empty.length))).toBeOnTheScreen();

    for (const at of empty) {
      await write(at, right(at));
    }
    expect(feel).toHaveBeenLastCalledWith("won");
    expect(styleOf(`face-${empty.at(-1)!}`)).toMatchObject({
      animationDelay: 0,
    });
    await screen.findByText(
      messages.freePlay.solved.modeLine(
        messages.freePlay.modeTag,
        messages.games.sudoku.name,
        levels.medio,
        sudokuVariant.classic,
      ),
      {},
      { timeout: 10_000 },
    );
    await fireEvent.press(
      screen.getByText(messages.freePlay.solved.again.sudoku),
    );
    await job(2);
    await layout();
    expect(waiting()).toBeOnTheScreen();
  });

  it("T-MOB-S692 changes the level and the variant during the wait, and plays only the last", async () => {
    await start();
    await job(1);
    await pickLevel("leve");
    await job(2);
    await pickVariant("classic", "irregular");
    expect(screen.queryByTestId("variant-sheet")).toBeNull();
    await job(3);
    expect(
      jobs.map(({ input: { weekday, variant } }) => [weekday, variant]),
    ).toEqual([
      [LEVEL_WEEKDAYS.medio, "classic"],
      [LEVEL_WEEKDAYS.leve, "classic"],
      [LEVEL_WEEKDAYS.leve, "irregular"],
    ]);
    expect(screen.queryByTestId("board-lines", hidden)).toBeNull();

    await jobs[0]!.finish();
    await jobs[1]!.finish();
    expect(waiting()).toBeOnTheScreen();
    await jobs[2]!.finish();
    await layout();
    const { givens } = puzzleOf("leve", "irregular");
    expect(
      screen.getByText(progress(givens.filter(Boolean).length, "leve")),
    ).toBeOnTheScreen();
    expect(label(0)).toContain(sudokuVariant.region(1));
    expect(styleOf("cell-0").width).toBe((358 - 22 - 24) / 9);
  });

  it("T-MOB-S693 offers another try when no puzzle came", async () => {
    writeSettings(settingsFrom(null));
    const fails = jest.fn(() => Promise.reject(new Error("no worker")));
    await render(<SudokuFreeScreen deps={{ generate: fails }} />);
    await screen.findByText(messages.freePlay.error.title);
    await fireEvent.press(screen.getByText(messages.freePlay.error.retry));
    await screen.findByText(messages.freePlay.error.title);
    expect(fails).toHaveBeenCalledTimes(2);
  });

  it("T-MOB-S694 freezes at the third mistake", async () => {
    await open({ mistakeLimit: true });
    for (const at of [first, second, third]) {
      await write(at, wrongDigit(right(at)));
    }
    expect(feel).toHaveBeenLastCalledWith("wrong");
    expect(
      screen.getByLabelText(messages.play.mistakes.frozen),
    ).toBeOnTheScreen();
    await write(fourth, right(fourth));
    expect(label(fourth)).toContain("vazia");
    expect(screen.queryByLabelText(/^Usar dica/)).toBeNull();
  });

  it("T-MOB-S1661c says a full grid is wrong, on the cells the device flow writes", async () => {
    writeSettings(settingsFrom(null));
    const said = jest.spyOn(AccessibilityInfo, "announceForAccessibility");
    await render(<PartidaSudoku />);
    await screen.findByText(/^Médio · \d+ de 81$/);
    await pickVariant("classic", "irregular");
    await pickLevel("leve");
    await screen.findByText(progress(78, "leve"));
    await layout();
    const text = messages.play.fullButWrong;
    await write(0, 8);
    await write(40, 8);
    await tap(80);
    // The flow taps "escrever 3" whole, and "escrever 4.*".
    expect(screen.getByLabelText(/^escrever 4 /)).toBeOnTheScreen();
    await key(4);
    expect(screen.queryByText(text)).toBeNull();
    await screen.findByText(text, {}, { timeout: 3_000 });
    expect(said.mock.calls.filter(([line]) => line === text)).toHaveLength(1);

    await press("escrever 3");
    expect(screen.queryByText(text)).toBeNull();
    expect(feel).toHaveBeenLastCalledWith("won");
  });

  it("T-MOB-S695 a hint fills a cell, says why in a card and lights its reason", async () => {
    await open();
    const before = label(10);
    await press(/^Usar dica — 3/);
    expect(label(10)).not.toBe(before);
    expect(label(10)).toContain(String(right(10)));
    expect(screen.getByTestId("hint-card", hidden)).toBeOnTheScreen();
    expect(
      screen.getByText(/^Na linha 2, coluna 2, só o 6 cabe/, hidden),
    ).toBeOnTheScreen();
    expect(screen.getByLabelText(/^Usar dica — 2/)).toBeOnTheScreen();
    const lit = [...Array(81).keys()].filter((at) =>
      screen
        .getByTestId(`face-${at}`, hidden)
        .children.some(
          (child) =>
            typeof child !== "string" &&
            StyleSheet.flatten(child.props.style as ViewStyle)
              ?.backgroundColor === `${light.accentSudoku}12`,
        ),
    );
    const { spotlight } = nextSudokuHint(
      puzzle.solution as readonly SudokuDigit[],
      puzzle.givens,
      puzzle.givens.map(() => null),
      puzzle.layout,
    )!;
    expect(lit).toEqual([...spotlight].sort((a, b) => a - b));
  });

  it("T-MOB-S696 the rules are the chosen variant's, in the sheet and behind the title", async () => {
    await open();
    const rules = async () => {
      await press(messages.play.rulesAria);
      const found = (["classic", "diagonal", "irregular"] as const).filter(
        (variant) => screen.queryByText(sudokuVariant.rules[variant]) !== null,
      );
      await fireEvent.press(screen.getByTestId("rules-backdrop", hidden));
      return found;
    };
    expect(await rules()).toEqual(["classic"]);
    await pickVariant("classic", "diagonal");
    await job(2);
    expect(await rules()).toEqual(["diagonal"]);
    await jobs[1]!.finish();
    await layout();
    expect(await rules()).toEqual(["diagonal"]);
    expect(label(0)).toContain(sudokuVariant.diagonals(1));
    await press(variants.triggerAria(sudokuVariant.diagonal));
    expect(screen.getByText(sudokuVariant.rules.diagonal)).toBeOnTheScreen();
  });

  it("T-MOB-S697 pencils notes, erases, undoes and redoes, each with a tick", async () => {
    await open();
    const { noteDigitAria, notingAria, eraseAria } = play.keypad;
    await tap(first);
    await press(notingAria);
    expect(feel).not.toHaveBeenCalled();
    await press(noteDigitAria(2));
    await press(noteDigitAria(7));
    expect(label(first)).toContain("rascunho 2, 7");
    expect(jest.mocked(feel).mock.calls).toEqual([["tick"], ["tick"]]);
    await press(messages.play.undo);
    expect(label(first)).toMatch(/rascunho 2$/);
    await press(messages.play.redo);
    expect(label(first)).toMatch(/rascunho 2, 7$/);
    await press(eraseAria);
    expect(label(first)).toMatch(/vazia$/);

    await press(notingAria);
    await key(right(first));
    expect(label(first)).toMatch(new RegExp(`: ${right(first)}$`));
    await press(eraseAria);
    expect(label(first)).toMatch(/vazia$/);
    await press(messages.play.undo);
    expect(label(first)).toMatch(new RegExp(`: ${right(first)}$`));
  });

  it("T-MOB-S698 a move leaves the frame's fixed parts and the keys alone", async () => {
    await open();
    await write(first, right(first));
    await tap(second);
    for (const drawn of [BackLink, Raised, sudokuCellLabel]) {
      jest.mocked(drawn as jest.Mock).mockClear();
    }

    await key(right(second));
    expect(label(second)).toContain(String(right(second)));
    expect(BackLink).not.toHaveBeenCalled();
    // The board's card. Every key, chip, tag and button draws one too.
    expect(Raised).toHaveBeenCalledTimes(1);
    expect(jest.mocked(sudokuCellLabel).mock.calls.length).toBeLessThan(35);
  });

  it("T-MOB-S699 asks the worker when no other generator is given", async () => {
    writeSettings(settingsFrom(null));
    await render(<SudokuFreeScreen />);
    await layout();
    await screen.findByText(/^Médio · \d+ de 81$/, {}, { timeout: 30_000 });
    expect(createWorkletRuntime).toHaveBeenCalled();
  });

  it("T-MOB-S703 leaving the screen stops the worker after its running turns", async () => {
    writeSettings(settingsFrom(null));
    const turns: (() => void)[] = [];
    const queued = jest.mocked(runOnRuntimeAsync);
    for (let lane = 0; lane < 3; lane++) {
      queued.mockImplementationOnce(
        () =>
          new Promise((resolve) => {
            turns.push(() => {
              resolve(null);
            });
          }),
      );
    }
    const { unmount } = await render(<SudokuFreeScreen />);
    await waitFor(() => {
      expect(turns).toHaveLength(3);
    });

    await unmount();
    await act(async () => {
      for (const finish of turns) {
        finish();
      }
      await new Promise((resolve) => setImmediate(resolve));
    });
    expect(queued).toHaveBeenCalledTimes(3);
  });

  it.each([
    ["variant", variants.triggerAria(sudokuVariant.classic)],
    ["rules", messages.play.rulesAria],
  ])(
    "T-MOB-S704 the %s sheet stays open when the puzzle comes, and closes",
    async (name, button) => {
      const sheet = `${name}-sheet`;
      await start();
      const { finish } = await job(1);
      await press(button);
      expect(screen.getByTestId(sheet)).toBeOnTheScreen();

      await finish();
      await layout();
      expect(screen.getByTestId(sheet)).toBeOnTheScreen();
      expect(screen.getByText(sudokuVariant.rules.classic)).toBeOnTheScreen();
      expect(screen.getByTestId("cell-0", hidden)).toBeOnTheScreen();
      const expanded = () =>
        screen.getByLabelText(button, hidden).props
          .accessibilityState as object;
      expect(expanded()).toEqual({ expanded: true });

      await fireEvent(screen.getByTestId(`${name}-modal`), "requestClose");
      expect(screen.queryByTestId(sheet)).toBeNull();
      expect(expanded()).toEqual({ expanded: false });
    },
  );

  it("T-MOB-S705 tilts the card as the site does", async () => {
    await start();
    const card = screen.getByTestId("board-card", hidden);
    expect(
      (StyleSheet.flatten(card.props.style as ViewStyle) as ViewStyle)
        .transform,
    ).toEqual([{ rotate: "-0.4deg" }]);
  });

  it("T-MOB-S706 points the hint card at a Formas cell", async () => {
    await start();
    await job(1);
    await pickVariant("classic", "irregular");
    await (await job(2)).finish();
    await layout();
    await press(/^Usar dica/);
    await fireEvent(screen.getByTestId("hint-card", hidden), "layout", {
      nativeEvent: { layout: { width: 180, height: 76 } },
    });
    // Cell 27, first in row 4, is 312/9 wide in a grid that starts at (11, 73.25).
    expect(
      StyleSheet.flatten(
        screen.getByTestId("hint-card", hidden).parent!.props
          .style as ViewStyle,
      ),
    ).toMatchObject({
      left: expect.closeTo(11 + 312 / 9 / 2 - 16) as number,
      top: expect.closeTo(73.25 + 3 * (312 / 9 + 3) - 8 - 76) as number,
    });
  });
});
