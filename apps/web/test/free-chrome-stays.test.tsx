import { generateBinairo } from "@miolos/games/binairo";
import { MINESWEEPER_LEVELS } from "@miolos/games/minesweeper";
import { normalizeWord, TERMO_VALIDATION_WORDS } from "@miolos/games/termo";
import { drawFreeTermoWords } from "@miolos/games/termo-free";
import { LEVEL_WEEKDAYS } from "@miolos/play/free-play/catalog";
import { messages } from "@miolos/play/i18n";
import { minesweeperFreeMessages } from "@miolos/play/minesweeper/free-messages";
import { initTermoPlayState } from "@miolos/play/termo/state";
import { act, fireEvent, render, screen } from "@testing-library/react";
import { useState, type ReactElement } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { BinairoFreeScreen } from "../src/free-play/binairo-free-screen";
import { CrosswordFreeScreen } from "../src/free-play/crossword-free-screen";
import { boardHost } from "../src/free-play/hosted-board";
import { MinesweeperFreeScreen } from "../src/free-play/minesweeper-free-screen";
import { NonogramFreeScreen } from "../src/free-play/nonogram-free-screen";
import { QueensFreeScreen } from "../src/free-play/queens-free-screen";
import { SudokuFreeScreen } from "../src/free-play/sudoku-free-screen";
import { TermoFreeScreen } from "../src/free-play/termo-free-screen";
import { PlayView } from "../src/termo/play-view";
import { flushGeneration } from "./free-generation";

const SEED = 20_261_230;
const DEPS = { pickSeed: () => SEED };
const WORD = drawFreeTermoWords(SEED, 1)[0] ?? "";
const MISS =
  TERMO_VALIDATION_WORDS.find((word) => word !== normalizeWord(WORD)) ?? "";

const { level, size, variant, sudokuVariant } = messages.freePlay;

const radio = (name: string) =>
  screen.getByRole("radio", { name, hidden: true });

const playState = () =>
  document.querySelector("main")?.getAttribute("data-play-state");

const title = () => document.querySelector("h1");

beforeEach(() => {
  window.localStorage.clear();
  vi.stubGlobal("fetch", vi.fn());
  HTMLElement.prototype.hidePopover = vi.fn();
});

afterEach(() => {
  vi.unstubAllGlobals();
});

async function openCores(): Promise<void> {
  fireEvent.click(
    screen.getByRole("button", { name: variant.aria(variant.cores) }),
  );
  await vi.dynamicImportSettled();
  await flushGeneration();
}

interface Case {
  readonly name: string;
  readonly screen: ReactElement;
  readonly pick: string;
  readonly open?: () => Promise<void>;
}

const CASES: readonly Case[] = [
  {
    name: "Binairo",
    screen: <BinairoFreeScreen deps={DEPS} />,
    pick: level.aria(level.leve),
  },
  {
    name: "Sudoku",
    screen: <SudokuFreeScreen deps={DEPS} />,
    pick: level.aria(level.leve),
  },
  {
    name: "Rainhas",
    screen: <QueensFreeScreen deps={DEPS} />,
    pick: level.aria(level.leve),
  },
  {
    name: "Cruzadinha",
    screen: <CrosswordFreeScreen deps={DEPS} />,
    pick: `${size.label}: ${size.option(7)}`,
  },
  {
    name: "Nonogram",
    screen: <NonogramFreeScreen deps={DEPS} />,
    pick: level.aria(level.leve),
  },
  {
    name: "Nonogram Cores",
    screen: <NonogramFreeScreen deps={DEPS} />,
    pick: level.aria(level.leve),
    open: openCores,
  },
];

describe("a level change keeps the free-play chrome (T-WEB-S2625)", () => {
  it.each(CASES)(
    "$name keeps its title node and the focused chip",
    async ({ screen: element, pick, open }) => {
      render(element);
      await flushGeneration();
      await open?.();
      const painted = title();
      const chip = radio(pick);
      chip.focus();

      fireEvent.click(chip);

      expect(playState()).toBe("generating");
      expect(title()).toBe(painted);
      expect(document.activeElement).toBe(chip);

      await flushGeneration();

      expect(playState()).toBe("playing");
      expect(title()).toBe(painted);
      expect(document.activeElement).toBe(chip);
    },
  );

  it("Termo keeps its title node from the first paint to the board", async () => {
    render(<TermoFreeScreen deps={DEPS} />);
    const painted = title();
    expect(playState()).toBe("skeleton");

    await flushGeneration();

    expect(playState()).toBe("playing");
    expect(title()).toBe(painted);
  });

  it("Campo Minado keeps its title node and the focused chip", () => {
    const { levels } = minesweeperFreeMessages;
    const { rows, columns, mines } = MINESWEEPER_LEVELS.intermediate;
    render(<MinesweeperFreeScreen deps={DEPS} />);
    const painted = title();
    const chip = radio(levels.aria(levels.intermediate, rows, columns, mines));
    chip.focus();

    fireEvent.click(chip);

    expect(chip).toHaveAttribute("aria-checked", "true");
    expect(title()).toBe(painted);
    expect(document.activeElement).toBe(chip);
  });
});

describe("a board never shows under another puzzle (T-WEB-S2626)", () => {
  it("is matched on the puzzle object, even when seed and run repeat", () => {
    const useNamed = boardHost(
      (puzzle: { readonly seed: number; readonly name: string }) => puzzle.name,
    );
    const seen: (readonly [string, string | undefined])[] = [];
    function Probe({ name }: { readonly name: string }) {
      const [puzzles] = useState(() => ({
        a: { seed: 1, name: "a" },
        b: { seed: 1, name: "b" },
      }));
      const puzzle = name === "a" ? puzzles.a : puzzles.b;
      const { current, host } = useNamed({ kind: "ready", run: 0, puzzle });
      seen.push([name, current?.board]);
      return host;
    }

    const { rerender } = render(<Probe name="a" />);
    rerender(<Probe name="b" />);

    expect(
      seen.filter(([name, board]) => board !== undefined && board !== name),
    ).toEqual([]);
    expect(seen.at(-1)).toEqual(["b", "b"]);
  });

  it("deals a fresh board's readouts after a level change with a fixed seed", async () => {
    const copy = messages.games.binairo.play;
    const clues = (name: "medio" | "dificil") =>
      generateBinairo({
        seed: SEED,
        weekday: LEVEL_WEEKDAYS[name],
      }).givens.filter((cell) => cell !== null).length;
    const readout = (filled: number) =>
      screen.queryByText(copy.progressLong(filled, 64));
    const { container } = render(<BinairoFreeScreen deps={DEPS} />);
    await flushGeneration();
    const empty = container.querySelector<HTMLElement>(
      '[data-cell-index][aria-label$="vazia"]',
    );
    fireEvent.click(empty ?? container);
    expect(readout(clues("medio") + 1)).not.toBeNull();

    fireEvent.click(radio(level.aria(level.dificil)));
    expect(readout(clues("medio") + 1)).toBeNull();
    fireEvent.click(radio(level.aria(level.medio)));
    expect(readout(clues("medio"))).not.toBeNull();
    fireEvent.click(radio(level.aria(level.dificil)));
    await flushGeneration();

    expect(readout(clues("dificil"))).not.toBeNull();
  });
});

describe("a board dropped before the next one settles never comes back (T-WEB-S2633)", () => {
  it("draws nothing of it on the way back to its level", async () => {
    vi.stubGlobal("scrollBy", vi.fn());
    const copy = messages.games.binairo.play;
    const { container } = render(<BinairoFreeScreen deps={DEPS} />);
    await flushGeneration();
    fireEvent.click(
      screen.getByRole("button", { name: messages.play.hint.available(3) }),
    );
    const clues = generateBinairo({
      seed: SEED,
      weekday: LEVEL_WEEKDAYS.medio,
    }).givens.filter((cell) => cell !== null).length;
    const hinted = copy.progressLong(clues + 1, 64);
    expect(screen.queryByText(hinted)).not.toBeNull();

    fireEvent.click(radio(level.aria(level.dificil)));
    const observer = new MutationObserver(() => undefined);
    observer.observe(container, {
      childList: true,
      characterData: true,
      characterDataOldValue: true,
      subtree: true,
    });
    fireEvent.click(radio(level.aria(level.medio)));
    const written = observer
      .takeRecords()
      .flatMap((record) => [
        record.oldValue,
        ...[...record.addedNodes].map((node) => node.textContent),
      ]);
    observer.disconnect();

    expect(written.join("\n")).not.toContain(hinted);
  });
});

async function typeWord(word: string): Promise<void> {
  await flushGeneration();
  for (const letter of word) {
    fireEvent.keyDown(document.body, { key: letter });
  }
}

const waiting = () =>
  screen.queryByRole("group", { name: /aguardando resposta$/ });

describe("free Termo takes a letter typed right after Enter (T-WEB-S2627)", () => {
  it("lands it in the next row", async () => {
    render(<TermoFreeScreen deps={DEPS} />);
    await typeWord(MISS);

    fireEvent.keyDown(document.body, { key: "Enter" });
    await act(() => Promise.resolve());
    fireEvent.keyDown(document.body, { key: "z" });

    const [first] = screen.getAllByRole("button", { name: /^letra \d de 5/ });
    expect(first).toHaveTextContent("z");
  });
});

describe("a held free Termo row is drawn before its verdict (T-WEB-S2628)", () => {
  it("is in the DOM as waiting, then judged", async () => {
    render(<TermoFreeScreen deps={DEPS} />);
    await typeWord(MISS);

    fireEvent.keyDown(document.body, { key: "Enter" });

    expect(waiting()).toHaveTextContent(MISS);

    await act(() => Promise.resolve());

    expect(waiting()).toBeNull();
  });
});

describe("the daily Termo takes no key before its record is read (T-WEB-S2629)", () => {
  it("draws the skeleton and ignores the keyboard", () => {
    const type = vi.fn();
    const state = initTermoPlayState("2026-08-01");

    render(
      <PlayView
        play={{
          state,
          used: 0,
          activeRow: 0,
          heldRow: null,
          keyboardState: {},
          unavailable: false,
          type,
          erase: vi.fn(),
          select: vi.fn(),
          submit: vi.fn(),
          retry: vi.fn(),
        }}
      />,
    );
    fireEvent.keyDown(document.body, { key: "a" });

    expect(playState()).toBe("skeleton");
    expect(type).not.toHaveBeenCalled();
  });
});

describe("a variant chosen with the arrow keys leaves its menu in place (T-WEB-S2630)", () => {
  it("keeps the trigger and the menu nodes, so the browser can hand focus back", async () => {
    render(<SudokuFreeScreen deps={DEPS} />);
    await flushGeneration();
    const trigger = screen.getByRole("button", {
      name: variant.triggerAria(sudokuVariant.classic),
    });
    const menu = radio(variant.aria(sudokuVariant.classic)).closest(
      "[popover]",
    );

    fireEvent.keyDown(radio(variant.aria(sudokuVariant.classic)), {
      key: "ArrowRight",
    });
    await flushGeneration();

    const picked = radio(variant.aria(sudokuVariant.diagonal));
    expect(picked).toHaveAttribute("aria-checked", "true");
    expect(document.activeElement).toBe(picked);
    expect(picked.closest("[popover]")).toBe(menu);
    expect(trigger).toBeInTheDocument();
    expect(trigger).toHaveAccessibleName(
      variant.triggerAria(sudokuVariant.diagonal),
    );
  });
});
