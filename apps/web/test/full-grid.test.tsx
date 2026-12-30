import {
  dailyNonogramResponseSchema,
  dailyQueensResponseSchema,
  dailySudokuResponseSchema,
} from "@miolos/core";
import { generateBinairo } from "@miolos/games/binairo";
import { generateColoredNonogram } from "@miolos/games/colored-nonogram";
import { generateNonogram, type NonogramClues } from "@miolos/games/nonogram";
import { generateQueens } from "@miolos/games/queens";
import { generateDailySudoku } from "@miolos/games/sudoku";
import { useFreeColoredNonogramBoard } from "@miolos/play/colored-nonogram/use-free-colored-nonogram-board";
import { FREE_PLAY_DATE } from "@miolos/play/free-play/catalog";
import { useFreeBinairoBoard } from "@miolos/play/free-play/use-free-binairo-board";
import { useFreeCrosswordBoard } from "@miolos/play/free-play/use-free-crossword-board";
import { useFreeNonogramBoard } from "@miolos/play/free-play/use-free-nonogram-board";
import { useFreeSudokuBoard } from "@miolos/play/free-play/use-free-sudoku-board";
import { solutionMarks } from "@miolos/play/nonogram/engine";
import type { BoardEdits } from "@miolos/play/play/undo";
import { useQueensBoard } from "@miolos/play/queens/use-queens-board";
import { readSettings, writeSettings } from "@miolos/play/settings/settings";
import type { SudokuDigit } from "@miolos/play/sudoku/state";
import { useSudokuPlay } from "@miolos/play/sudoku/use-sudoku-play";
import { act, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { SEVEN_DAILY } from "./crossword-seven";
import { FREE_SUDOKU } from "./free-sudoku-puzzle";

vi.mock("@miolos/play/play/sync", () => ({
  startCompletionSync: () => () => undefined,
  flushPendingCompletions: () => Promise.resolve(),
}));

const SEED = 544;
const SECOND = 1000;

interface Seat {
  readonly edits: () => BoardEdits;
  readonly status: () => string;
  readonly select: (index: number) => void;
  readonly right: (index: number) => void;
  readonly wrong: (index: number) => void;
  readonly clear: (index: number) => void;
  readonly hint: () => void;
}

interface Game<S extends Seat = Seat> {
  // The cells a right grid needs, and the cell the last of them is lost to.
  readonly cells: readonly number[];
  readonly lost: number;
  readonly open: () => S;
}

const cellsWhere = <T,>(grid: readonly T[], keep: (value: T) => boolean) =>
  grid.flatMap((value, index) => (keep(value) ? [index] : []));

function sudokuSeat(open: () => ReturnType<typeof useFreeSudokuBoard>) {
  const { result } = renderHook(open);
  const input = () => result.current.input;
  const digit = (index: number) => FREE_SUDOKU.solution[index]!;
  const enter = (index: number, value: SudokuDigit) => {
    input().selectCell(index);
    input().enterDigit(value);
  };
  return {
    input,
    edits: () => input().edits,
    status: () => result.current.state.status,
    select: (index: number) => input().selectCell(index),
    right: (index: number) => enter(index, digit(index)),
    wrong: (index: number) => enter(index, other(digit(index))),
    clear: (index: number) => {
      input().selectCell(index);
      input().clearCell();
    },
    hint: () => input().revealHint(),
  };
}

const other = (digit: SudokuDigit) => ((digit % 9) + 1) as SudokuDigit;

const sudokuCells = cellsWhere(FREE_SUDOKU.daily.givens, (cell) => cell === 0);
const sudoku = {
  cells: sudokuCells,
  lost: sudokuCells.at(-1)!,
  open: () => sudokuSeat(() => useFreeSudokuBoard(FREE_SUDOKU)),
};

interface Marks {
  readonly selectCell: (index: number) => void;
  readonly enterValue: (value: 0 | 1) => void;
  readonly clearCell: () => void;
  readonly revealHint: () => void;
  readonly edits: BoardEdits;
}

function markSeat<C extends Marks>(
  controls: () => C,
  state: () => {
    readonly status: string;
    readonly entries: readonly unknown[];
  },
  rightMark: (index: number) => 0 | 1,
) {
  const mark = (index: number, value: 0 | 1) => {
    controls().selectCell(index);
    controls().enterValue(value);
  };
  return {
    controls,
    mark,
    entries: () => state().entries,
    status: () => state().status,
    edits: () => controls().edits,
    select: (index: number) => controls().selectCell(index),
    right: (index: number) => mark(index, rightMark(index)),
    wrong: (index: number) => mark(index, rightMark(index) === 1 ? 0 : 1),
    clear: (index: number) => {
      controls().selectCell(index);
      controls().clearCell();
    },
    hint: () => controls().revealHint(),
  };
}

const BINAIRO = generateBinairo({ seed: SEED, weekday: 1 });
const binairoCells = cellsWhere(BINAIRO.givens, (cell) => cell === null);
const binairo = {
  cells: binairoCells,
  lost: binairoCells.at(-1)!,
  open: () => {
    const { result } = renderHook(() =>
      useFreeBinairoBoard({
        seed: SEED,
        daily: {
          game: "binairo",
          date: FREE_PLAY_DATE,
          size: 8,
          givens: [...BINAIRO.givens],
        },
        solution: BINAIRO.solution,
      }),
    );
    return markSeat(
      () => result.current.controls,
      () => result.current.state,
      (index) => BINAIRO.solution[index]!,
    );
  },
};

const QUEENS = generateQueens({ seed: SEED, weekday: 1 });
const queens = {
  cells: cellsWhere(QUEENS.solution, (mark) => mark === 1),
  lost: QUEENS.solution.indexOf(0),
  open: () => {
    const daily = dailyQueensResponseSchema.parse({
      game: "queens",
      date: FREE_PLAY_DATE,
      size: QUEENS.size,
      regions: QUEENS.regions,
    });
    const { result } = renderHook(() => useQueensBoard(daily));
    return markSeat(
      () => result.current,
      () => result.current.state,
      (index) => (QUEENS.solution[index] === 1 ? 1 : 0),
    );
  },
};

const plainNonogram = (clues: NonogramClues, solution: readonly number[]) => ({
  cells: cellsWhere(solution, (mark) => mark === 1),
  lost: solution.indexOf(0),
  open: () => {
    const daily = dailyNonogramResponseSchema.parse({
      game: "nonogram",
      date: FREE_PLAY_DATE,
      size: 5,
      clues,
    });
    const { result } = renderHook(() =>
      useFreeNonogramBoard({ seed: SEED, daily, tones: "r".repeat(25) }),
    );
    return markSeat(
      () => result.current.controls,
      () => result.current.state,
      (index) => (solution[index] === 1 ? 1 : 0),
    );
  },
});
const { clues: CLUES } = generateNonogram(SEED, 1);
const nonogram = plainNonogram(CLUES, solutionMarks(CLUES)!);

const COLORED = generateColoredNonogram(SEED, 5);
const colored = {
  cells: cellsWhere(COLORED.solution, (tone) => tone !== 0),
  lost: COLORED.solution.indexOf(0),
  open: () => {
    const { result } = renderHook(() =>
      useFreeColoredNonogramBoard({ ...COLORED, date: FREE_PLAY_DATE }),
    );
    const seat = markSeat(
      () => result.current.controls,
      () => result.current.state,
      (index) => (COLORED.solution[index] === 0 ? 0 : 1),
    );
    return {
      ...seat,
      right: (index: number) => {
        const tone = COLORED.solution[index]!;
        if (tone !== 0) {
          seat.controls().setTone(tone);
        }
        seat.right(index);
      },
    };
  },
};

const letters = SEVEN_DAILY.grid.flat();
const crosswordCells = cellsWhere(letters, (letter) => letter !== null);
const crossword = {
  cells: crosswordCells,
  lost: crosswordCells.at(-1)!,
  open: () => {
    const { result } = renderHook(() =>
      useFreeCrosswordBoard({ seed: SEED, daily: SEVEN_DAILY }),
    );
    const type = (index: number, letter: string) => {
      result.current.selectCell(index);
      result.current.typeLetter(letter);
    };
    return {
      edits: () => result.current.edits,
      status: () => result.current.state.status,
      select: (index: number) => result.current.selectCell(index),
      right: (index: number) => type(index, letters[index]!),
      wrong: (index: number) => type(index, letters[index] === "z" ? "y" : "z"),
      clear: (index: number) => {
        result.current.selectCell(index);
        result.current.backspace();
      },
      hint: () => result.current.revealHint(),
    };
  },
};

const GAMES: readonly (readonly [string, Game])[] = [
  ["Sudoku", sudoku],
  ["Binairo", binairo],
  ["Rainhas", queens],
  ["Cruzadinha", crossword],
  ["Nonogram", nonogram],
  ["Cores", colored],
];

const wait = (ms: number) => {
  act(() => {
    vi.advanceTimersByTime(ms);
  });
};
const does = (move: () => void) => {
  act(move);
};
const shows = (seat: Seat) => seat.edits().fullButWrong;

function turnsTrueAfterASecond(seat: Seat) {
  expect(shows(seat)).toBe(false);
  wait(SECOND - 1);
  expect(shows(seat)).toBe(false);
  wait(1);
  expect(shows(seat)).toBe(true);
}

function fill(
  seat: Seat,
  { cells, lost }: Game,
  wrong: readonly number[] = [lost],
) {
  for (const cell of cells.slice(0, -wrong.length)) {
    does(() => seat.right(cell));
  }
  for (const cell of wrong) {
    does(() => seat.wrong(cell));
  }
}

function full<S extends Seat>(game: Game<S>): S {
  const seat = game.open();
  fill(seat, game);
  return seat;
}

function setSettings(patch: {
  readonly mistakeLimit?: boolean;
  readonly lockDigit?: boolean;
}) {
  const { mistakeLimit = false, lockDigit = false } = patch;
  const current = readSettings();
  does(() => {
    writeSettings({
      ...current,
      mistakeLimit,
      games: {
        ...current.games,
        sudoku: { ...current.games.sudoku, lockDigit },
      },
    });
  });
}

beforeEach(() => {
  window.localStorage.clear();
  vi.useFakeTimers();
});

afterEach(() => {
  vi.useRealTimers();
});

describe("a full wrong grid says so after a second (T-PLAY-S1620)", () => {
  it.each(GAMES)("%s", (_name, game) => {
    const seat = full(game);
    turnsTrueAfterASecond(seat);
    expect(seat.status()).toBe("playing");

    does(() => {
      seat.clear(game.lost);
    });
    expect(shows(seat)).toBe(false);
    does(() => {
      seat.right(game.cells.at(-1)!);
    });
    expect(seat.status()).toBe("solved");
    expect(shows(seat)).toBe(false);
    wait(5 * SECOND);
    expect(shows(seat)).toBe(false);
  });
});

describe("a grid solved move by move never says so (T-PLAY-S1621)", () => {
  it.each(GAMES)("%s", (_name, { open, cells }) => {
    const seat = open();
    for (const cell of cells) {
      does(() => seat.right(cell));
      expect(shows(seat)).toBe(false);
      wait(5 * SECOND);
      expect(shows(seat)).toBe(false);
    }
    expect(seat.status()).toBe("solved");
  });
});

describe("a value passed through in under a second stays quiet (T-PLAY-S1622)", () => {
  it("the Binairo cycle on the last cell", () => {
    const zero = binairoCells.findLast((at) => BINAIRO.solution[at] === 0)!;
    const seat = binairo.open();
    for (const cell of binairoCells.filter((at) => at !== zero)) {
      does(() => seat.right(cell));
    }
    does(() => seat.controls().tapCell(zero, "tap"));
    expect(seat.entries()[zero]).toBe(1);
    wait(SECOND / 2);
    expect(shows(seat)).toBe(false);
    does(() => seat.controls().tapCell(zero, "tap"));
    expect(seat.status()).toBe("solved");
    wait(5 * SECOND);
    expect(shows(seat)).toBe(false);
  });

  it("the Rainhas cycle through a queen, with the queens already at the total", () => {
    const seat = full(queens);
    const blank = cellsWhere(seat.entries(), (entry) => entry === null).at(-1)!;
    for (const mark of [0, 1, null]) {
      wait(SECOND * 0.6);
      expect(shows(seat)).toBe(false);
      does(() => seat.controls().tapCell(blank, "tap"));
      expect(seat.entries()[blank]).toBe(mark);
    }
    turnsTrueAfterASecond(seat);
  });

  it("the double tap that locks a digit", () => {
    setSettings({ lockDigit: true });
    const seat = sudoku.open();
    const last = sudoku.lost;
    for (const cell of sudokuCells.slice(0, -1)) {
      does(() => seat.right(cell));
    }
    const digit = other(FREE_SUDOKU.solution[last]!);
    does(() => seat.select(last));
    does(() => seat.input().lock.pressDigit(digit, true));
    wait(200);
    expect(shows(seat)).toBe(false);
    does(() => seat.input().lock.pressDigit(digit, true));
    expect(seat.input().lock.locked).toBe(digit);
    wait(5 * SECOND);
    expect(shows(seat)).toBe(false);
  });

  it("a Nonogram drag past the total", () => {
    const seat = nonogram.open();
    const [first, ...rest] = Array.from({ length: 25 }, (_, at) => at);
    does(() => seat.controls().strokeStart(first!, "tap"));
    for (const cell of rest) {
      wait(SECOND / 2);
      expect(shows(seat)).toBe(false);
      does(() => seat.controls().paintOver(cell));
    }
    turnsTrueAfterASecond(seat);
  });
});

describe("a picture is full by its painted cells (T-PLAY-S1623)", () => {
  const PICTURES = [
    ["Nonogram", nonogram],
    ["Cores", colored],
  ] as const;

  it.each(PICTURES)(
    "%s needs no ✕, and too much paint counts",
    (_name, game) => {
      writeSettings({
        ...readSettings(),
        games: {
          ...readSettings().games,
          nonogram: { ...readSettings().games.nonogram, lineCross: "off" },
        },
      });
      const seat = full(game);
      expect(seat.entries()).not.toContain(0);
      turnsTrueAfterASecond(seat);

      does(() => seat.right(game.cells.at(-1)!));
      expect(seat.status()).toBe("playing");
      turnsTrueAfterASecond(seat);
    },
  );

  it.each(PICTURES)(
    "%s is not full with every cell decided and too few painted",
    (_name, game) => {
      const seat = game.open();
      for (const cell of game.cells.slice(0, -1)) {
        does(() => seat.right(cell));
      }
      for (const cell of cellsWhere(seat.entries(), (mark) => mark === null)) {
        if (seat.entries()[cell] === null) {
          does(() => seat.mark(cell, 0));
        }
      }
      expect(seat.entries()).not.toContain(null);
      wait(5 * SECOND);
      expect(shows(seat)).toBe(false);
    },
  );

  it("never says so when the clues have no single solution", () => {
    const one = Array.from({ length: 5 }, () => [1]);
    const seat = plainNonogram(
      { size: 5, rows: one, cols: one },
      Array.from({ length: 25 }, () => 0),
    ).open();
    for (let cell = 0; cell < 5; cell += 1) {
      does(() => seat.mark(cell, 1));
    }
    wait(5 * SECOND);
    expect(shows(seat)).toBe(false);
  });
});

const DAILY_SUDOKU = dailySudokuResponseSchema.parse({
  game: "sudoku",
  date: "2026-12-30",
  ...(({ givens, tier }) => ({ givens, tier }))(
    generateDailySudoku({ seed: SEED, weekday: 1 }),
  ),
});
const dailyCells = cellsWhere(DAILY_SUDOKU.givens, (cell) => cell === 0);

function openDailySudoku() {
  const { result, unmount } = renderHook(() => useSudokuPlay(DAILY_SUDOKU));
  wait(0);
  return { play: () => result.current, unmount };
}

function fillDailyWrong(play: () => ReturnType<typeof useSudokuPlay>) {
  for (const cell of dailyCells) {
    const digit = play().solution![cell]!;
    does(() => {
      play().selectCell(cell);
      play().enterDigit(cell === dailyCells.at(-1) ? other(digit) : digit);
    });
  }
}

describe("every edit starts the second again, and nothing else does (T-PLAY-S1624)", () => {
  it("a second wrong edit", () => {
    const seat = full(binairo);
    wait(SECOND);
    does(() => seat.select(binairoCells[0]!));
    expect(shows(seat)).toBe(true);
    does(() => seat.wrong(binairoCells[0]!));
    turnsTrueAfterASecond(seat);
  });

  it("undo and redo", () => {
    const seat = full(sudoku);
    wait(SECOND);
    does(() => seat.wrong(sudokuCells[0]!));
    turnsTrueAfterASecond(seat);

    does(() => seat.edits().onUndo!());
    turnsTrueAfterASecond(seat);
    does(() => seat.edits().onRedo!());
    turnsTrueAfterASecond(seat);

    does(() => seat.edits().onUndo!());
    expect(shows(seat)).toBe(false);
    wait(SECOND / 2);
    does(() => seat.edits().onRedo!());
    turnsTrueAfterASecond(seat);
  });

  it("the clock and the caret leave it alone", () => {
    const { play } = openDailySudoku();
    fillDailyWrong(play);
    const before = play().elapsed;
    wait(SECOND - 1);
    does(() => play().selectCell(dailyCells[0]!));
    does(() => play().toggleNoting());
    expect(play().edits.fullButWrong).toBe(false);
    wait(1);
    expect(play().edits.fullButWrong).toBe(true);
    for (let tick = 0; tick < 3; tick += 1) {
      wait(SECOND);
      expect(play().edits.fullButWrong).toBe(true);
    }
    expect(play().elapsed).toBeGreaterThan(before);
  });
});

describe("the three-mistake line wins (T-PLAY-S1625)", () => {
  it("never shows once the third counted write freezes the board, until the limit is off", () => {
    setSettings({ mistakeLimit: true });
    const renders: BoardEdits[] = [];
    const seat = sudokuSeat(() => {
      const board = useFreeSudokuBoard(FREE_SUDOKU);
      renders.push(board.input.edits);
      return board;
    });
    fill(seat, sudoku, sudokuCells.slice(-3));
    expect(seat.edits().mistakesLeft).toBe(0);
    wait(5 * SECOND);
    expect(shows(seat)).toBe(false);

    setSettings({});
    turnsTrueAfterASecond(seat);
    setSettings({ mistakeLimit: true });
    expect(shows(seat)).toBe(false);
    setSettings({});
    turnsTrueAfterASecond(seat);
    expect(
      renders.filter((edits) => edits.mistakesLeft === 0 && edits.fullButWrong),
    ).toEqual([]);
  });

  it("shows over a held third tap, and leaves when a move elsewhere counts it", () => {
    setSettings({ mistakeLimit: true });
    const seat = binairo.open();
    const one = binairoCells.findLast((at) => BINAIRO.solution[at] === 0)!;
    const others = binairoCells.filter((at) => at !== one);
    for (const cell of others.slice(2)) {
      does(() => seat.right(cell));
    }
    for (const cell of others.slice(0, 2)) {
      does(() => seat.wrong(cell));
    }
    does(() => seat.controls().tapCell(one, "tap"));
    expect(seat.edits().mistakesLeft).toBe(1);
    turnsTrueAfterASecond(seat);

    does(() => seat.controls().tapCell(others[0]!, "tap"));
    expect(seat.edits().mistakesLeft).toBe(0);
    expect(shows(seat)).toBe(false);
    wait(5 * SECOND);
    expect(shows(seat)).toBe(false);
  });
});

describe("a full wrong grid that was left or hinted (T-PLAY-S1626)", () => {
  it("shows a second after its record is restored", () => {
    const first = openDailySudoku();
    fillDailyWrong(first.play);
    first.unmount();

    const { play } = openDailySudoku();
    expect(play().filled).toBe(81);
    expect(play().edits.fullButWrong).toBe(false);
    wait(SECOND - 1);
    expect(play().edits.fullButWrong).toBe(false);
    wait(1);
    expect(play().edits.fullButWrong).toBe(true);
  });

  it("leaves with a hint, and returns when the grid is still wrong", () => {
    const seat = sudoku.open();
    fill(seat, sudoku, sudokuCells.slice(-2));
    wait(SECOND);
    expect(shows(seat)).toBe(true);
    does(() => seat.hint());
    expect(seat.status()).toBe("playing");
    turnsTrueAfterASecond(seat);
  });
});
