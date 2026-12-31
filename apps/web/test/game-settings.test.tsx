import {
  dailySudokuResponseSchema,
  FREE_HINTS_PER_PUZZLE,
  type DailySudokuResponse,
} from "@miolos/core";
import { generateDailySudoku } from "@miolos/games/sudoku";
import { formatElapsed, messages } from "@miolos/play/i18n";
import {
  playRecordKey,
  type SudokuPlayRecord,
} from "@miolos/play/play/play-record";
import { readSettings, writeSettings } from "@miolos/play/settings/settings";
import {
  act,
  fireEvent,
  render,
  renderHook,
  screen,
  within,
} from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { GamesSection } from "../app/ajustes/games-section";
import { ArchiveSudokuScreen } from "../src/archive/sudoku-screen";
import { SudokuFreeScreen } from "../src/free-play/sudoku-free-screen";
import wrongMark from "../src/play/wrong-mark.module.css";
import { solutionDigits } from "@miolos/play/sudoku/engine";
import {
  useSudokuPlay,
  type SudokuPlay,
} from "@miolos/play/sudoku/use-sudoku-play";
import { PlayView } from "../src/sudoku/play-view";
import styles from "../src/sudoku/sudoku-board.module.css";
import { SudokuScreen } from "../src/sudoku/sudoku-screen";
import { flushGeneration } from "./free-generation";
import { openTab } from "./open-tab";
import { serverPaint } from "./server-paint";

import { drawnText } from "./drawn-text";

const sync = vi.hoisted(() => ({
  startCompletionSync: vi.fn(() => () => undefined),
  flushPendingCompletions: vi.fn((record?: unknown) => Promise.resolve(record)),
}));
vi.mock("@miolos/play/play/sync", () => sync);

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn() }),
  usePathname: () => "/",
}));

const DATE = "2026-08-01";
const PUZZLE = generateDailySudoku({ seed: 42, weekday: 1 });
const DAILY: DailySudokuResponse = dailySudokuResponseSchema.parse({
  game: "sudoku",
  date: DATE,
  givens: PUZZLE.givens,
  tier: PUZZLE.tier,
});
const FREE_DEPS = { pickSeed: () => 42 };

const copy = messages.settings.games;
const FIRST_EMPTY = PUZZLE.givens.indexOf(0);

function unreadPlay(): SudokuPlay {
  const seen: SudokuPlay[] = [];
  renderHook(() => {
    seen.push(useSudokuPlay(DAILY));
  });
  const [first] = seen;
  if (first === undefined) {
    throw new Error("the play hook never ran");
  }
  return first;
}

function patch(next: {
  showClock?: boolean;
  sudoku?: Partial<ReturnType<typeof readSettings>["games"]["sudoku"]>;
}): void {
  const current = readSettings();
  act(() => {
    writeSettings({
      showClock: next.showClock ?? current.showClock,
      endAnimation: current.endAnimation,
      mistakeLimit: current.mistakeLimit,
      games: {
        ...current.games,
        sudoku: { ...current.games.sudoku, ...next.sudoku },
      },
    });
  });
}

function cellAt(index: number): HTMLElement {
  const cell = document.querySelector<HTMLElement>(
    `[data-cell-index="${String(index)}"]`,
  );
  if (cell === null) {
    throw new Error(`no cell at ${String(index)}`);
  }
  return cell;
}

function concludedRecord(): SudokuPlayRecord {
  const solution = solutionDigits(PUZZLE.givens) ?? [];
  return {
    v: 1,
    game: "sudoku",
    date: DATE,
    entries: PUZZLE.givens.map((given, index) =>
      given === 0 ? (solution[index] ?? null) : null,
    ),
    grid: [...solution],
    elapsedMs: 272_000,
    hintsUsed: 0,
    concluded: true,
    pendingSync: false,
    syncOutcome: "recorded",
  };
}

beforeEach(() => {
  localStorage.clear();
});

afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

describe("Mostrar cronômetro hides the clock and nothing else (T-WEB-S589)", () => {
  it("shows no timer and no Tempo row on the daily, the archive and the skeleton", () => {
    patch({ showClock: false });

    const daily = render(<SudokuScreen daily={DAILY} />);
    expect(screen.queryByRole("timer")).toBeNull();
    expect(screen.queryByText(messages.play.timerLabel)).toBeNull();
    daily.unmount();

    const archive = render(<ArchiveSudokuScreen daily={DAILY} />);
    expect(screen.queryByRole("timer")).toBeNull();
    expect(screen.queryByText(messages.play.timerLabel)).toBeNull();
    archive.unmount();

    render(<PlayView play={unreadPlay()} />);
    expect(screen.queryByText(messages.play.timerLabel)).toBeNull();
  });

  it("shows the clock by default, including in the server markup", () => {
    expect(serverPaint(<SudokuScreen daily={DAILY} />).innerHTML).toContain(
      messages.play.timerLabel,
    );
    render(<SudokuScreen daily={DAILY} />);
    expect(screen.getAllByRole("timer").length).toBeGreaterThan(0);
  });

  it("keeps counting while hidden", () => {
    vi.useFakeTimers({ toFake: ["Date", "setInterval", "clearInterval"] });
    patch({ showClock: false });
    render(<SudokuScreen daily={DAILY} />);

    act(() => {
      vi.advanceTimersByTime(65_000);
    });
    patch({ showClock: true });
    expect(screen.getAllByRole("timer")[0]?.textContent).toMatch(/^01:0[4-6]$/);
  });

  it("shows the recorded time on a concluded day with the clock hidden", async () => {
    patch({ showClock: false });
    localStorage.setItem(
      playRecordKey("sudoku", DATE),
      JSON.stringify(concludedRecord()),
    );
    render(<SudokuScreen daily={DAILY} />);
    await act(async () => {
      await import("../src/play/conclusion-view");
    });

    const stamped = messages.conclusion.stampAria(
      messages.games.sudoku.conclusion.title,
      formatElapsed(272_000),
      0,
    );
    expect(screen.getByLabelText(stamped)).toBeInTheDocument();
  });
});

describe("Destacar linha, coluna e bloco paints the selection's reach only when on (T-WEB-S590)", () => {
  function reach(): number {
    return document.querySelectorAll(
      `.${styles.cellUnit}, .${styles.cellSameDigit}`,
    ).length;
  }

  it("paints the unit and the same digit by default, nothing when off", () => {
    render(<SudokuScreen daily={DAILY} />);
    act(() => {
      cellAt(FIRST_EMPTY).focus();
    });
    expect(reach()).toBeGreaterThan(0);

    patch({ sudoku: { highlightSelection: false } });
    expect(reach()).toBe(0);
  });

  it("still spotlights the cells a hint explains, with the highlight off", () => {
    patch({ sudoku: { highlightSelection: false } });
    render(<SudokuScreen daily={DAILY} />);
    expect(reach()).toBe(0);

    fireEvent.click(
      screen.getByRole("button", {
        name: messages.play.hint.available(FREE_HINTS_PER_PUZZLE),
      }),
    );
    expect(reach()).toBeGreaterThan(0);
  });
});

describe("Ajustes lists every setting, saves it on this device and updates open boards (T-WEB-S593)", () => {
  it("groups the switches: the clock, the end animation and the mistake limit under Em todos os jogos, then each game's own", () => {
    render(<GamesSection />);
    expect(screen.getAllByRole("tab").map((tab) => tab.textContent)).toEqual([
      copy.tabs.general,
      "Cruzadinha",
      "Sudoku",
      "Nonogram",
      "Binairo",
      "Rainhas",
      "Campo Minado",
    ]);

    const general = screen.getByRole("group", { name: copy.general });
    expect(within(general).getAllByRole("switch").map(drawnText)).toEqual([
      copy.on,
      copy.on,
      copy.off,
    ]);
    expect(
      within(general).getByRole("switch", { name: copy.flags.showClock.label }),
    ).toBeInTheDocument();
    expect(
      within(general).getByRole("switch", {
        name: copy.flags.endAnimation.label,
      }),
    ).toBeInTheDocument();
    expect(
      within(general).getByRole("switch", {
        name: copy.flags.mistakeLimit.label,
      }),
    ).toBeInTheDocument();

    openTab("Sudoku");
    const sudoku = screen.getByRole("group", { name: "Sudoku" });
    expect(
      within(sudoku)
        .getAllByRole("switch")
        .map((s) => s.getAttribute("aria-labelledby")),
    ).toHaveLength(4);
    for (const label of [
      copy.flags.showErrors.label,
      copy.flags.lockDigit.label,
      copy.flags.highlightSelection.label,
      copy.flags.cleanNotes.label,
    ]) {
      expect(
        within(sudoku).getByRole("switch", { name: label }),
      ).toBeInTheDocument();
    }
    openTab("Rainhas");
    const queens = screen.getByRole("group", { name: "Rainhas" });
    expect(
      within(queens)
        .getAllByRole("switch")
        .map((s) => s.getAttribute("aria-checked")),
    ).toEqual(["false", "true", "true", "false"]);
    for (const label of [
      copy.flags.showErrors.label,
      copy.flags.highlightRegion.label,
      copy.flags.fadeQueenLines.label,
      copy.flags.autoCross.label,
    ]) {
      expect(
        within(queens).getByRole("switch", { name: label }),
      ).toBeInTheDocument();
    }
    openTab("Cruzadinha");
    const crossword = screen.getByRole("group", { name: "Cruzadinha" });
    expect(within(crossword).getAllByRole("switch")).toHaveLength(2);
    for (const label of [
      copy.flags.showErrors.label,
      copy.flags.skipFilled.label,
    ]) {
      expect(
        within(crossword).getByRole("switch", { name: label }),
      ).toBeInTheDocument();
    }
    for (const name of ["Binairo"]) {
      openTab(name);
      const group = screen.getByRole("group", { name });
      expect(within(group).getAllByRole("switch")).toHaveLength(1);
      expect(
        within(group).getByRole("switch", {
          name: copy.flags.showErrors.label,
        }),
      ).toBeInTheDocument();
    }
    openTab("Nonogram");
    const nonogram = screen.getByRole("group", { name: "Nonogram" });
    expect(within(nonogram).getAllByRole("switch")).toHaveLength(3);
    for (const label of [
      copy.flags.strikePlacedRuns.label,
      copy.flags.straightDrag.label,
    ]) {
      expect(
        within(nonogram).getByRole("switch", { name: label }),
      ).toBeInTheDocument();
    }
  });

  it("describes each switch and can turn every one off and on again", () => {
    render(<GamesSection />);
    const seen = new Set<HTMLElement>();
    for (const tab of screen.getAllByRole("tab")) {
      fireEvent.click(tab);
      for (const toggle of screen.getAllByRole("switch")) {
        if (seen.has(toggle)) {
          continue;
        }
        seen.add(toggle);
        const before = toggle.getAttribute("aria-checked");
        expect(toggle).toHaveAccessibleDescription();
        fireEvent.click(toggle);
        expect(toggle.getAttribute("aria-checked")).not.toBe(before);
        fireEvent.click(toggle);
        expect(toggle.getAttribute("aria-checked")).toBe(before);
      }
    }
    expect(seen.size).toBe(3 + 4 + 1 + 3 + 4 + 2 + 1);
  });

  it("persists a switch to this device and updates a mounted board at once", () => {
    render(
      <>
        <SudokuScreen daily={DAILY} />
        <GamesSection />
      </>,
    );
    const cell = cellAt(FIRST_EMPTY);
    act(() => {
      cell.focus();
    });
    const wrongDigit =
      ((solutionDigits(PUZZLE.givens)?.[FIRST_EMPTY] ?? 1) % 9) + 1;
    fireEvent.keyDown(cell, { key: String(wrongDigit) });
    expect(cell.querySelector(`.${wrongMark.mark}`)).toBeNull();

    openTab("Sudoku");
    const sudoku = screen.getByRole("group", { name: "Sudoku" });
    fireEvent.click(
      within(sudoku).getByRole("switch", { name: copy.flags.showErrors.label }),
    );

    expect(cell.querySelector(`.${wrongMark.mark}`)).not.toBeNull();
    expect(
      JSON.parse(localStorage.getItem("miolos-settings") ?? "{}"),
    ).toMatchObject({ games: { sudoku: { showErrors: true } } });
  });
});

describe("the in-game dialog carries the same switches for this game (T-WEB-S593)", () => {
  beforeEach(() => {
    HTMLDialogElement.prototype.showModal = function showModal() {
      this.setAttribute("open", "");
      this.querySelector<HTMLElement>("button")?.focus();
    };
    HTMLDialogElement.prototype.close = function close() {
      this.removeAttribute("open");
      this.dispatchEvent(new Event("close"));
    };
  });

  it("opens with the clock group and this game's switches, and Fechar returns focus to the button", async () => {
    render(<SudokuScreen daily={DAILY} />);
    const trigger = screen.getByRole("button", { name: copy.dialog.trigger });

    fireEvent.click(trigger);
    const dialog = await screen.findByRole("dialog", {
      name: copy.dialog.title,
    });
    expect(within(dialog).getByText(copy.dialog.note)).toBeInTheDocument();
    expect(
      within(dialog).getByRole("switch", { name: copy.flags.showClock.label }),
    ).toHaveFocus();
    for (const label of [
      copy.flags.showErrors.label,
      copy.flags.lockDigit.label,
      copy.flags.highlightSelection.label,
      copy.flags.cleanNotes.label,
    ]) {
      expect(
        within(dialog).getByRole("switch", { name: label }),
      ).toBeInTheDocument();
    }

    fireEvent.click(
      within(dialog).getByRole("button", { name: copy.dialog.close }),
    );
    expect(dialog).not.toHaveAttribute("open");
    expect(trigger).toHaveFocus();
    expect(
      within(dialog).queryAllByRole("switch", { hidden: true }),
    ).toHaveLength(0);
  });

  it("free play has no clock, so its general group holds the end animation and the mistake limit", async () => {
    render(<SudokuFreeScreen deps={FREE_DEPS} />);
    await flushGeneration();

    fireEvent.click(screen.getByRole("button", { name: copy.dialog.trigger }));
    const dialog = await screen.findByRole("dialog", {
      name: copy.dialog.title,
    });
    const general = within(dialog).getByRole("group", { name: copy.general });
    expect(
      within(general)
        .getAllByRole("switch")
        .map((s) => s.getAttribute("aria-labelledby")),
    ).toHaveLength(2);
    expect(
      within(general).getByRole("switch", {
        name: copy.flags.endAnimation.label,
      }),
    ).toBeInTheDocument();
    expect(
      within(general).getByRole("switch", {
        name: copy.flags.mistakeLimit.label,
      }),
    ).toBeInTheDocument();
    expect(
      within(dialog).queryByRole("switch", {
        name: copy.flags.showClock.label,
      }),
    ).toBeNull();
    expect(
      within(dialog).getByRole("switch", { name: copy.flags.showErrors.label }),
    ).toBeInTheDocument();
  });

  it("a switch thrown in the dialog reaches the board behind it", async () => {
    render(<SudokuScreen daily={DAILY} />);
    fireEvent.click(screen.getByRole("button", { name: copy.dialog.trigger }));
    const dialog = await screen.findByRole("dialog", {
      name: copy.dialog.title,
    });

    const clock = within(dialog).getByRole("switch", {
      name: copy.flags.showClock.label,
    });
    fireEvent.click(clock);
    expect(screen.queryByRole("timer")).toBeNull();

    fireEvent.click(
      within(dialog).getByRole("switch", { name: copy.flags.showClock.label }),
    );
    expect(screen.getAllByRole("timer").length).toBeGreaterThan(0);
  });

  it("does not render the chrome's button on a loading skeleton", () => {
    const painted = serverPaint(<SudokuScreen daily={DAILY} />);
    expect(
      within(painted).queryByRole("button", { name: copy.dialog.trigger }),
    ).toBeNull();
  });
});
