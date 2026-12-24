import {
  generateDailySudoku,
  sudokuCriteriaForWeekday,
  SudokuGenerationError,
} from "@miolos/games/sudoku";
import { generateSudokuVariant } from "@miolos/games/sudoku-variants";
import { LEVEL_WEEKDAYS } from "@miolos/play/free-play/catalog";
import { messages } from "@miolos/play/i18n";
import { fireEvent, render, screen } from "@testing-library/react";
import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";

import { SudokuFreeScreen } from "../src/free-play/sudoku-free-screen";
import tipStyles from "../src/play/info-tip.module.css";
import { flushGeneration } from "./free-generation";

const SEED = 20_260_812;

const LEVE_PUZZLE = generateDailySudoku({
  seed: SEED,
  weekday: LEVEL_WEEKDAYS.leve,
});

function stableDeps(overrides: {
  readonly seeds: readonly number[];
  readonly generate?: typeof generateSudokuVariant;
}) {
  const queue = [...overrides.seeds];
  const pickSeed = vi.fn(() => {
    const seed = queue.shift();
    if (seed === undefined) {
      throw new Error("the test drew more seeds than it pinned");
    }
    return seed;
  });
  return {
    deps: {
      pickSeed,
      ...(overrides.generate !== undefined
        ? { generate: overrides.generate }
        : {}),
    },
    pickSeed,
  };
}

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("free-play Sudoku generation states (T-WEB-S118)", () => {
  it("server-renders the generating skeleton with its marker — the static shell", () => {
    const markup = renderToStaticMarkup(<SudokuFreeScreen />);

    expect(markup).toContain('data-play-state="generating"');
    expect(markup).toContain(messages.freePlay.generating);

    expect(markup).toContain(`class="${tipStyles.button ?? ""}"`);
  });

  it("retries with a fresh seed on SudokuGenerationError, up to three", async () => {
    vi.stubGlobal("fetch", vi.fn());
    const failures = new SudokuGenerationError(
      1,
      sudokuCriteriaForWeekday(LEVEL_WEEKDAYS.medio),
      1,
    );
    let calls = 0;
    const generate: typeof generateSudokuVariant = (options) => {
      calls += 1;
      if (calls <= 2) {
        throw failures;
      }
      return generateSudokuVariant(options);
    };
    const { deps, pickSeed } = stableDeps({
      seeds: [1, 2, SEED],
      generate,
    });

    const { container } = render(<SudokuFreeScreen deps={deps} />);
    await flushGeneration();

    expect(
      container.querySelector("main")?.getAttribute("data-play-state"),
    ).toBe("playing");
    expect(pickSeed).toHaveBeenCalledTimes(3);
  });

  it("shows the error card after three throws, and its retry regenerates", async () => {
    vi.stubGlobal("fetch", vi.fn());
    const failure = new SudokuGenerationError(
      1,
      sudokuCriteriaForWeekday(LEVEL_WEEKDAYS.medio),
      1,
    );
    let calls = 0;
    const generate: typeof generateSudokuVariant = (options) => {
      calls += 1;
      if (calls <= 3) {
        throw failure;
      }
      return generateSudokuVariant(options);
    };
    const { deps, pickSeed } = stableDeps({
      seeds: [1, 2, 3, SEED],
      generate,
    });

    const { container } = render(<SudokuFreeScreen deps={deps} />);
    await flushGeneration();

    expect(
      container.querySelector("main")?.getAttribute("data-play-state"),
    ).toBe("error");
    expect(screen.getByText(messages.freePlay.error.title)).toBeInTheDocument();
    expect(pickSeed).toHaveBeenCalledTimes(3);

    fireEvent.click(screen.getByText(messages.freePlay.error.retry));
    await flushGeneration();

    expect(
      container.querySelector("main")?.getAttribute("data-play-state"),
    ).toBe("playing");
    expect(pickSeed).toHaveBeenCalledTimes(4);
  });
});

describe("free-play Sudoku zero-fetch solve, no timer (T-WEB-S119)", () => {
  it(
    "solves a pinned Leve puzzle into the solved card with zero fetch calls",
    { timeout: 20_000 },
    async () => {
      const fetchMock = vi.fn();
      vi.stubGlobal("fetch", fetchMock);

      const { deps } = stableDeps({ seeds: [SEED, SEED] });

      const { container } = render(<SudokuFreeScreen deps={deps} />);
      await flushGeneration();

      expect(
        screen.queryByText(messages.play.timerLabel),
      ).not.toBeInTheDocument();
      expect(container.textContent).not.toContain("00:00");

      fireEvent.click(
        screen.getByRole("radio", {
          name: messages.freePlay.level.aria("Leve"),
        }),
      );
      await flushGeneration();

      for (const [index, given] of LEVE_PUZZLE.givens.entries()) {
        if (given !== 0) {
          continue;
        }
        const digit = LEVE_PUZZLE.solution[index];
        const cell = container.querySelector<HTMLElement>(
          `[data-cell-index="${index}"]`,
        );
        if (cell === null) {
          break;
        }
        fireEvent.click(cell);
        fireEvent.click(
          screen.getByRole("button", {
            name: messages.games.sudoku.play.keypad.digitAria(Number(digit)),
          }),
        );
      }

      expect(
        screen.getByText(messages.freePlay.solved.stamp),
      ).toBeInTheDocument();
      expect(fetchMock).not.toHaveBeenCalled();
    },
  );

  it("control: a deliberate fetch is recorded by the same stub shape", async () => {
    const fetchMock = vi.fn().mockResolvedValue(new Response("{}"));
    vi.stubGlobal("fetch", fetchMock);

    await fetch("/anything");

    expect(fetchMock).toHaveBeenCalledTimes(1);
  });
});

describe("free play's keypad tallies the board too (T-WEB-S653)", () => {
  it("fades the key of a digit placed nine times", async () => {
    vi.stubGlobal("fetch", vi.fn());
    const { deps } = stableDeps({ seeds: [SEED, SEED] });
    const { container } = render(<SudokuFreeScreen deps={deps} />);
    await flushGeneration();
    fireEvent.click(
      screen.getByRole("radio", {
        name: messages.freePlay.level.aria("Leve"),
      }),
    );
    await flushGeneration();
    const keypad = messages.games.sudoku.play.keypad;
    const digit = LEVE_PUZZLE.solution[LEVE_PUZZLE.givens.indexOf(0)] ?? 1;

    for (const [index, given] of LEVE_PUZZLE.givens.entries()) {
      const cell = container.querySelector<HTMLElement>(
        `[data-cell-index="${index}"]`,
      );
      if (given !== 0 || LEVE_PUZZLE.solution[index] !== digit || !cell) {
        continue;
      }
      fireEvent.click(cell);
      fireEvent.keyDown(
        screen.getByRole("group", {
          name: messages.games.sudoku.play.boardAria,
        }),
        { key: String(digit) },
      );
    }

    expect(
      screen.getByRole("button", { name: keypad.digitCompleteAria(digit) }),
    ).toBeInTheDocument();
  });
});
