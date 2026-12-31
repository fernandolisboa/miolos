import {
  dailyNonogramResponseSchema,
  dailyQueensResponseSchema,
  dailySudokuResponseSchema,
  type DailyBinairoResponse,
  type DailyMinesweeperResponse,
  type DailySudokuResponse,
} from "@miolos/core";
import { generateBinairo, solveBinairo } from "@miolos/games/binairo";
import { generateNonogram } from "@miolos/games/nonogram";
import { generateQueens } from "@miolos/games/queens";
import { generateDailySudoku } from "@miolos/games/sudoku";
import { useBinairoPlay } from "@miolos/play/binairo/use-binairo-play";
import { useCrosswordPlay } from "@miolos/play/crossword/use-crossword-play";
import { useMinesweeperPlay } from "@miolos/play/minesweeper/use-minesweeper-play";
import { useNonogramPlay } from "@miolos/play/nonogram/use-nonogram-play";
import {
  playRecordKey,
  playRecordSchema,
  type BinairoPlayRecord,
  type PlayRecord,
} from "@miolos/play/play/play-record";
import { useQueensPlay } from "@miolos/play/queens/use-queens-play";
import { readSettings, writeSettings } from "@miolos/play/settings/settings";
import { useSudokuPlay } from "@miolos/play/sudoku/use-sudoku-play";
import { useTermoPlay } from "@miolos/play/termo/use-termo-play";
import { act, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { SEVEN_DAILY } from "./crossword-seven";

const sync = vi.hoisted(() => ({
  startCompletionSync: vi.fn(() => () => undefined),
  flushPendingCompletions: vi.fn(() => Promise.resolve()),
}));
vi.mock("@miolos/play/play/sync", () => sync);

vi.mock("@miolos/play/telemetry/client", () => ({
  postPuzzleStarted: vi.fn(),
}));

const DATE = "2026-07-30";
const KEY = playRecordKey("binairo", DATE);

const PUZZLE = generateBinairo({ seed: 20_260_730, weekday: 3 });
const DAILY: DailyBinairoResponse = {
  game: "binairo",
  date: DATE,
  size: 8,
  givens: [...PUZZLE.givens],
};
const SOLUTION = solveBinairo(PUZZLE.givens) ?? [];
const OPEN = PUZZLE.givens.flatMap((given, at) => (given === null ? [at] : []));
const FIRST = OPEN[0] ?? 0;
const SECOND = OPEN[1] ?? 0;

const solutionAt = (cell: number) => SOLUTION[cell] ?? 0;

let visibility: DocumentVisibilityState = "visible";

function stored(): BinairoPlayRecord {
  const raw = window.localStorage.getItem(KEY);
  const record = playRecordSchema.parse(JSON.parse(raw ?? "null"));
  if (record.game !== "binairo") {
    throw new Error(`the binairo key holds a ${record.game} record`);
  }
  return record;
}

function write(record: PlayRecord): void {
  window.localStorage.setItem(
    playRecordKey(record.game, record.date),
    JSON.stringify(record),
  );
}

function announce(): void {
  act(() => {
    window.dispatchEvent(new StorageEvent("storage"));
  });
}

function otherTabWrites(
  change: (record: BinairoPlayRecord) => Partial<BinairoPlayRecord>,
): void {
  const record = stored();
  write({ ...record, ...change(record) });
}

const placing =
  (cell: number) =>
  (record: BinairoPlayRecord): Partial<BinairoPlayRecord> => ({
    entries: record.entries.map((entry, at) =>
      at === cell ? solutionAt(cell) : entry,
    ),
  });

function solved(): Partial<BinairoPlayRecord> {
  return {
    entries: PUZZLE.givens.map((given, at) =>
      given === null ? solutionAt(at) : null,
    ),
    grid: PUZZLE.givens.map((given, at) => given ?? solutionAt(at)),
    concluded: true,
    pendingSync: true,
    elapsedMs: 4_000,
  };
}

function leaveOneOpen(view: ReturnType<typeof mount>): number {
  for (const cell of OPEN.slice(0, -1)) {
    place(view, cell);
  }
  const last = OPEN.at(-1) ?? 0;
  act(() => {
    view.result.current.selectCell(last);
  });
  return last;
}

function setVisibility(next: DocumentVisibilityState): void {
  visibility = next;
  act(() => {
    document.dispatchEvent(new Event("visibilitychange"));
  });
}

function pass(ms: number): void {
  act(() => {
    vi.advanceTimersByTime(ms);
  });
}

function mount(claimed = false) {
  const view = renderHook(
    (remotelyClaimed: boolean) => useBinairoPlay(DAILY, remotelyClaimed),
    { initialProps: claimed },
  );
  pass(0);
  return view;
}

function place(view: ReturnType<typeof mount>, cell: number): void {
  act(() => {
    view.result.current.selectCell(cell);
  });
  act(() => {
    view.result.current.enterValue(solutionAt(cell));
  });
}

const shown = (view: ReturnType<typeof mount>, cell: number) =>
  view.result.current.state.entries[cell];

beforeEach(() => {
  vi.clearAllMocks();
  window.localStorage.clear();
  vi.useFakeTimers();
  visibility = "visible";
  vi.spyOn(document, "visibilityState", "get").mockImplementation(
    () => visibility,
  );
});

afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

describe("a move made in another tab (T-WEB-S2643)", () => {
  it("shows on the storage event, and a move here then keeps both", () => {
    const view = mount();

    otherTabWrites(placing(FIRST));
    announce();
    expect(shown(view, FIRST)).toBe(solutionAt(FIRST));

    place(view, SECOND);
    expect(stored().entries[FIRST]).toBe(solutionAt(FIRST));
    expect(stored().entries[SECOND]).toBe(solutionAt(SECOND));
  });
});

describe("a tab that missed the storage event (T-WEB-S2644)", () => {
  it("takes the other board when it becomes visible again", () => {
    const view = mount();
    setVisibility("hidden");

    otherTabWrites(placing(FIRST));
    setVisibility("visible");

    expect(shown(view, FIRST)).toBe(solutionAt(FIRST));
    expect(stored().entries[FIRST]).toBe(solutionAt(FIRST));
  });

  it("takes it on pageshow too", () => {
    const view = mount();

    otherTabWrites(placing(FIRST));
    act(() => {
      window.dispatchEvent(new Event("pageshow"));
    });

    expect(shown(view, FIRST)).toBe(solutionAt(FIRST));
  });
});

describe("a stale tab being closed (T-WEB-S2645)", () => {
  it("writes nothing over the other tab's board", () => {
    mount();
    otherTabWrites(placing(FIRST));
    const setItem = vi.spyOn(Storage.prototype, "setItem");

    act(() => {
      window.dispatchEvent(new Event("pagehide"));
    });

    expect(setItem).not.toHaveBeenCalled();
  });

  it("writes nothing when the storage event is not rendered yet", () => {
    const view = mount();
    act(() => {
      view.result.current.tapCell(FIRST, "tap");
    });
    pass(2_000);
    otherTabWrites((record) => ({
      ...placing(SECOND)(record),
      mistakes: [SECOND],
    }));
    const setItem = vi.spyOn(Storage.prototype, "setItem");

    act(() => {
      window.dispatchEvent(new StorageEvent("storage"));
      window.dispatchEvent(new Event("pagehide"));
      // Before the adopted board renders, as when the tab is really closing.
      expect(setItem).not.toHaveBeenCalled();
    });

    expect(shown(view, SECOND)).toBe(solutionAt(SECOND));
    expect(stored().mistakes).toEqual([SECOND]);
  });

  it("keeps the clock stopped for a tab left in the back cache", () => {
    const view = mount();
    otherTabWrites(placing(FIRST));

    act(() => {
      window.dispatchEvent(new Event("pagehide"));
    });
    pass(100_000);

    expect(view.result.current.state.timer.runningSince).toBeNull();
    expect(view.result.current.elapsed).toBeLessThan(1_000);
  });
});

describe("a write that has not seen the other tab's (T-WEB-S2646)", () => {
  it("takes the other board instead, and the clock keeps running", () => {
    const view = mount();
    otherTabWrites(placing(FIRST));

    place(view, SECOND);

    expect(shown(view, FIRST)).toBe(solutionAt(FIRST));
    expect(stored().entries[FIRST]).toBe(solutionAt(FIRST));
    expect(view.result.current.state.timer.runningSince).not.toBeNull();
  });
});

describe("the local undo after another tab's board (T-WEB-S2647)", () => {
  it("is dropped with a new board and kept on a clock-only write", () => {
    const view = mount();
    place(view, FIRST);
    expect(view.result.current.edits.onUndo).not.toBeNull();

    otherTabWrites((record) => ({ elapsedMs: record.elapsedMs + 60_000 }));
    announce();
    expect(view.result.current.edits.onUndo).not.toBeNull();

    otherTabWrites(placing(SECOND));
    announce();
    expect(view.result.current.edits.onUndo).toBeNull();
    expect(view.result.current.edits.onRedo).toBeNull();
  });
});

describe("a game finished in another tab (T-WEB-S2648)", () => {
  it("ends this one with that result, and queues no completion here", () => {
    const view = mount();
    pass(30_000);
    otherTabWrites(solved);

    announce();
    pass(2_000);

    expect(view.result.current.state.endedElsewhere).toBe(true);
    expect(view.result.current.state.status).toBe("solved");
    expect(view.result.current.elapsed).toBe(4_000);
    expect(sync.flushPendingCompletions).not.toHaveBeenCalled();
    expect(stored()).toMatchObject({ concluded: true, elapsedMs: 4_000 });
  });
});

describe("finished against unfinished (T-WEB-S2649)", () => {
  it("keeps the win animation for a finish here after taking a board", () => {
    const view = mount();
    otherTabWrites(placing(FIRST));
    announce();
    for (const cell of OPEN.slice(1)) {
      place(view, cell);
    }

    expect(view.result.current.state.status).toBe("solved");
    expect(view.result.current.state.endedElsewhere).toBeUndefined();
    expect(sync.flushPendingCompletions).toHaveBeenCalledTimes(1);
  });

  it("lets a finish here beat an unfinished board from elsewhere", () => {
    const view = mount();
    const last = leaveOneOpen(view);
    otherTabWrites((record) => ({ entries: record.entries.map(() => null) }));

    act(() => {
      view.result.current.enterValue(solutionAt(last));
    });

    expect(stored().concluded).toBe(true);
    expect(sync.flushPendingCompletions).toHaveBeenCalledTimes(1);
  });

  it("never writes an unfinished board over a finished one", () => {
    const view = mount();
    otherTabWrites(solved);

    place(view, FIRST);

    expect(stored().concluded).toBe(true);
    expect(view.result.current.state.status).toBe("solved");
  });
});

describe("a game both tabs finish (T-WEB-S2656)", () => {
  it("keeps the first result and queues nothing for the second", () => {
    const view = mount();
    const last = leaveOneOpen(view);
    otherTabWrites(solved);

    act(() => {
      view.result.current.enterValue(solutionAt(last));
    });
    pass(1_000);

    expect(stored().elapsedMs).toBe(4_000);
    expect(view.result.current.elapsed).toBe(4_000);
    expect(sync.flushPendingCompletions).not.toHaveBeenCalled();
  });
});

describe("the clock across tabs (T-WEB-S2650)", () => {
  it("never writes a lower time when a finish beats the other tab", () => {
    const view = mount();
    const last = leaveOneOpen(view);
    otherTabWrites(() => ({ elapsedMs: 90_000 }));

    act(() => {
      view.result.current.enterValue(solutionAt(last));
    });

    expect(stored().concluded).toBe(true);
    expect(stored().elapsedMs).toBe(90_000);
  });

  it("catches up on return and never goes backwards in storage", () => {
    const view = mount();
    setVisibility("hidden");
    otherTabWrites(() => ({ elapsedMs: 90_000 }));

    act(() => {
      window.dispatchEvent(new Event("pagehide"));
    });
    expect(stored().elapsedMs).toBe(90_000);

    setVisibility("visible");
    pass(1_000);
    expect(view.result.current.elapsed).toBe(91_000);
  });

  it("catches a running tab up on the storage event, keeping its own lead", () => {
    const view = mount();

    otherTabWrites(() => ({ elapsedMs: 90_000 }));
    announce();
    expect(view.result.current.elapsed).toBe(90_000);

    pass(5_000);
    otherTabWrites(placing(FIRST));
    otherTabWrites(() => ({ elapsedMs: 10_000 }));
    announce();
    expect(view.result.current.elapsed).toBe(95_000);
  });

  it("leaves a hidden tab paused", () => {
    const view = mount();
    setVisibility("hidden");

    otherTabWrites(placing(FIRST));
    announce();

    expect(shown(view, FIRST)).toBe(solutionAt(FIRST));
    expect(view.result.current.state.timer.runningSince).toBeNull();
  });
});

describe("taking or catching up writes nothing back (T-WEB-S2651)", () => {
  it("stays silent after another tab's board and clock", () => {
    const view = mount();
    otherTabWrites(placing(FIRST));
    const setItem = vi.spyOn(Storage.prototype, "setItem");

    announce();
    pass(3_000);
    announce();

    expect(shown(view, FIRST)).toBe(solutionAt(FIRST));
    expect(setItem).not.toHaveBeenCalled();
  });

  it("stays silent in a hidden tab", () => {
    mount();
    setVisibility("hidden");
    otherTabWrites(placing(FIRST));
    const setItem = vi.spyOn(Storage.prototype, "setItem");

    announce();
    pass(3_000);

    expect(setItem).not.toHaveBeenCalled();
  });

  it("does not restart a clock the server's claim has stopped", () => {
    const view = mount();
    view.rerender(true);
    pass(0);
    otherTabWrites(placing(FIRST));
    // A clock that runs even for an instant gains time and writes it.
    let now = Date.now();
    vi.spyOn(Date, "now").mockImplementation(() => (now += 3));
    const setItem = vi.spyOn(Storage.prototype, "setItem");

    announce();
    pass(3_000);

    expect(view.result.current.state.timer.runningSince).toBeNull();
    expect(setItem).not.toHaveBeenCalled();
  });

  it.each([false, true])(
    "lets two screens of one game settle (claimed: %s)",
    (claimed) => {
      const first = mount();
      const second = mount();
      first.rerender(claimed);
      second.rerender(claimed);
      pass(0);
      place(first, FIRST);
      let now = Date.now();
      vi.spyOn(Date, "now").mockImplementation(() => (now += 3));
      announce();
      const setItem = vi.spyOn(Storage.prototype, "setItem");

      for (let round = 0; round < 5; round += 1) {
        announce();
      }

      expect(shown(second, FIRST)).toBe(solutionAt(FIRST));
      expect(setItem).not.toHaveBeenCalled();
    },
  );
});

describe("boards that survive the round trip (T-WEB-S2652)", () => {
  it("a second tab opened on a Sudoku with notes writes nothing", () => {
    const puzzle = generateDailySudoku({ seed: 20_260_730, weekday: 3 });
    const daily: DailySudokuResponse = dailySudokuResponseSchema.parse({
      game: "sudoku",
      date: DATE,
      givens: puzzle.givens,
      tier: puzzle.tier,
    });
    const empty = puzzle.givens.indexOf(0);
    const first = renderHook(() => useSudokuPlay(daily));
    pass(0);
    act(() => {
      first.result.current.selectCell(empty);
    });
    act(() => {
      first.result.current.toggleNote(1);
    });
    const setItem = vi.spyOn(Storage.prototype, "setItem");

    const second = renderHook(() => useSudokuPlay(daily));
    pass(0);
    announce();

    expect(second.result.current.state.notes[empty]).not.toBe(0);
    expect(first.result.current.edits.onUndo).not.toBeNull();
    expect(setItem).not.toHaveBeenCalled();
  });

  it("a second tab opened on a Campo Minado writes nothing", () => {
    const daily: DailyMinesweeperResponse = {
      game: "minesweeper",
      date: DATE,
      rows: 16,
      columns: 10,
      mines: Array.from({ length: 160 }, (_, at) => (at % 7 === 0 ? 1 : 0)),
      start: 1,
    };
    renderHook(() => useMinesweeperPlay(daily));
    pass(0);
    const setItem = vi.spyOn(Storage.prototype, "setItem");

    renderHook(() => useMinesweeperPlay(daily));
    pass(0);
    announce();

    expect(setItem).not.toHaveBeenCalled();
  });
});

function secondScreenWrites(screen: () => unknown): number {
  const setItem = vi.spyOn(Storage.prototype, "setItem");
  renderHook(screen);
  pass(0);
  announce();
  return setItem.mock.calls.length;
}

describe("every other board survives the round trip too (T-WEB-S2657)", () => {
  it("a Rainhas with its automatic X and a counted mistake", () => {
    writeSettings({
      ...readSettings(),
      mistakeLimit: true,
      games: {
        ...readSettings().games,
        queens: { ...readSettings().games.queens, autoCross: true },
      },
    });
    const puzzle = generateQueens({ seed: 20_261_014, weekday: 1 });
    const daily = dailyQueensResponseSchema.parse({
      game: "queens",
      date: DATE,
      size: puzzle.size,
      regions: puzzle.regions,
    });
    const first = renderHook(() => useQueensPlay(daily));
    pass(0);
    act(() => {
      first.result.current.tapCell(0, "right");
    });
    expect(first.result.current.state.autoCrossed.size).toBeGreaterThan(0);
    const wrong = [...puzzle.solution.keys()].find(
      (cell) =>
        puzzle.solution[cell] === 0 &&
        first.result.current.state.entries[cell] === null,
    );
    act(() => {
      first.result.current.selectCell(wrong ?? 0);
    });
    act(() => {
      first.result.current.enterValue(1);
    });
    expect(first.result.current.state.mistakes.cells).toContain(wrong);

    expect(secondScreenWrites(() => useQueensPlay(daily))).toBe(0);
  });

  it("a Nonogram with a mark", () => {
    const puzzle = generateNonogram(20_260_730, 3);
    const daily = dailyNonogramResponseSchema.parse({
      game: "nonogram",
      date: DATE,
      size: puzzle.size,
      clues: puzzle.clues,
    });
    const first = renderHook(() => useNonogramPlay(daily));
    pass(0);
    act(() => {
      first.result.current.selectCell(0);
    });
    act(() => {
      first.result.current.enterValue(0);
    });

    expect(secondScreenWrites(() => useNonogramPlay(daily))).toBe(0);
  });

  it("a Cruzadinha with a letter", () => {
    const first = renderHook(() => useCrosswordPlay(SEVEN_DAILY));
    pass(0);
    act(() => {
      first.result.current.selectCell(0);
    });
    act(() => {
      first.result.current.typeLetter("c");
    });

    expect(secondScreenWrites(() => useCrosswordPlay(SEVEN_DAILY))).toBe(0);
  });

  it("a Termo with a judged row", () => {
    write({
      v: 1,
      game: "termo",
      date: DATE,
      guesses: [
        {
          guess: "cafes",
          tiles: ["absent", "present", "absent", "absent", "present"],
        },
      ],
      elapsedMs: 1_000,
      hintsUsed: 0,
      concluded: false,
      pendingSync: false,
      syncOutcome: "pending",
    });
    const daily = { game: "termo", date: DATE } as const;
    renderHook(() => useTermoPlay(daily));
    pass(0);

    expect(secondScreenWrites(() => useTermoPlay(daily))).toBe(0);
  });
});

describe("a store that refuses the write (T-WEB-S2653)", () => {
  it("keeps the move and its undo", () => {
    const view = mount();
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new Error("full");
    });

    place(view, FIRST);
    place(view, SECOND);
    announce();

    expect(shown(view, FIRST)).toBe(solutionAt(FIRST));
    expect(shown(view, SECOND)).toBe(solutionAt(SECOND));
    expect(view.result.current.edits.onUndo).not.toBeNull();
  });
});
