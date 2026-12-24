import { generateNonogram } from "@miolos/games/nonogram";
import { motifTones } from "@miolos/games/nonogram-colors";
import { LEVEL_WEEKDAYS } from "@miolos/play/free-play/catalog";
import { messages } from "@miolos/play/i18n";
import { fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { NonogramFreeScreen } from "../src/free-play/nonogram-free-screen";
import boardStyles from "../src/nonogram/nonogram-board.module.css";
import { flushGeneration } from "./free-generation";
import { installPointerStubs, stubElementFromPoint } from "./pointer";

const SEED = 20_260_812;
const LEVE_PUZZLE = generateNonogram(SEED, LEVEL_WEEKDAYS.leve);

function stableDeps(seeds: readonly number[]) {
  const queue = [...seeds];
  return {
    pickSeed: () => {
      const seed = queue.shift();
      if (seed === undefined) {
        throw new Error("the test drew more seeds than it pinned");
      }
      return seed;
    },
  };
}

function cells(container: HTMLElement): HTMLElement[] {
  return [...container.querySelectorAll<HTMLElement>("[data-cell-index]")];
}

function cellAt(container: HTMLElement, index: number): HTMLElement | null {
  return container.querySelector<HTMLElement>(`[data-cell-index="${index}"]`);
}

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("free-play Nonogram zero-fetch solve and the nameless picture (T-WEB-S120)", () => {
  it("paints the picture from the clues alone and shows it unnamed on the solved card", async () => {
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);
    const { container } = render(
      <NonogramFreeScreen deps={stableDeps([SEED, SEED])} />,
    );
    await flushGeneration();

    fireEvent.click(
      screen.getByRole("radio", { name: messages.freePlay.level.aria("Leve") }),
    );
    await flushGeneration();

    const size = LEVE_PUZZLE.size;
    for (let row = 0; row < size; row += 1) {
      for (let column = 0; column < size; column += 1) {
        if (LEVE_PUZZLE.reveal.solution[row]?.[column] !== true) {
          continue;
        }
        const cell = cellAt(container, row * size + column);
        if (cell === null) {
          break;
        }
        fireEvent.click(cell);
      }
    }

    expect(
      await screen.findByText(messages.freePlay.solved.stamp),
    ).toBeInTheDocument();
    expect(
      await screen.findByRole("img", {
        name: messages.freePlay.solved.pictureAria,
      }),
    ).toBeInTheDocument();

    expect(document.body.textContent).not.toContain(LEVE_PUZZLE.reveal.name);
    expect(document.body.textContent).not.toContain(LEVE_PUZZLE.reveal.motifId);
    expect(document.body.innerHTML).not.toContain(LEVE_PUZZLE.reveal.name);

    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("control: the fixture's reveal actually carries a name to leak", () => {
    expect(LEVE_PUZZLE.reveal.name.length).toBeGreaterThan(0);
    expect(LEVE_PUZZLE.reveal.motifId.length).toBeGreaterThan(0);
  });
});

describe("level switch remounts the board (T-WEB-S121)", () => {
  it("resets the entries and regenerates at LEVEL_WEEKDAYS[level]'s size", async () => {
    vi.stubGlobal("fetch", vi.fn());
    const seeds = [SEED, SEED + 1, SEED + 2];
    const { container } = render(
      <NonogramFreeScreen deps={stableDeps(seeds)} />,
    );
    await flushGeneration();

    const medio = generateNonogram(SEED, LEVEL_WEEKDAYS.medio);
    expect(medio.size).toBe(10);
    expect(cells(container)).toHaveLength(100);

    const first = cellAt(container, 0);
    expect(first).not.toBeNull();
    if (first !== null) {
      fireEvent.click(first);
      expect(first.className).toContain(boardStyles.cellFilled);
    }

    fireEvent.click(
      screen.getByRole("radio", { name: messages.freePlay.level.aria("Leve") }),
    );
    await flushGeneration();
    const leve = generateNonogram(SEED + 1, LEVEL_WEEKDAYS.leve);
    expect(leve.size).toBe(5);
    expect(cells(container)).toHaveLength(25);

    for (const cell of cells(container)) {
      expect(cell.className).not.toContain(boardStyles.cellFilled);
    }

    fireEvent.click(
      screen.getByRole("radio", {
        name: messages.freePlay.level.aria("Difícil"),
      }),
    );
    await flushGeneration();
    const dificil = generateNonogram(SEED + 2, LEVEL_WEEKDAYS.dificil);
    expect(dificil.size).toBe(15);
    expect(cells(container)).toHaveLength(225);
  });
});

describe("free-play Nonogram right click (T-WEB-S500a)", () => {
  it("crosses with the right button and fills with the left, through the shared board", async () => {
    installPointerStubs();
    vi.stubGlobal("fetch", vi.fn());
    const { container } = render(
      <NonogramFreeScreen deps={stableDeps([SEED, SEED + 1])} />,
    );
    await flushGeneration();
    fireEvent.click(
      screen.getByRole("radio", { name: messages.freePlay.level.aria("Leve") }),
    );
    await flushGeneration();
    stubElementFromPoint(container);
    const board = screen.getByRole("group", {
      name: messages.games.nonogram.play.boardAria(5),
    });
    const press = (index: number, button: number) => {
      const at = {
        clientX: index,
        clientY: 0,
        pointerId: 1,
        pointerType: "mouse",
        button,
      };
      fireEvent.pointerDown(board, at);
      fireEvent.pointerUp(board, at);
    };

    press(0, 2);
    press(1, 0);

    expect(cellAt(container, 0)?.className).toContain(boardStyles.cellCrossed);
    expect(cellAt(container, 1)?.className).toContain(boardStyles.cellFilled);
    expect(fireEvent.contextMenu(board)).toBe(false);
  });
});

describe("the free-play picture is painted from the device (T-WEB-S904)", () => {
  it("paints the solved picture in its motif's tones, still with zero fetches ", async () => {
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);
    const { container } = render(
      <NonogramFreeScreen deps={stableDeps([SEED, SEED])} />,
    );
    await flushGeneration();
    fireEvent.click(
      screen.getByRole("radio", { name: messages.freePlay.level.aria("Leve") }),
    );
    await flushGeneration();

    const size = LEVE_PUZZLE.size;
    LEVE_PUZZLE.reveal.solution.forEach((row, y) => {
      row.forEach((filled, x) => {
        const cell = cellAt(container, y * size + x);
        if (filled && cell !== null) {
          fireEvent.click(cell);
        }
      });
    });

    const tones = motifTones(
      LEVE_PUZZLE.reveal.motifId,
      LEVE_PUZZLE.reveal.mirrored,
    );
    const painted = [
      ...(
        await screen.findByRole("img", {
          name: messages.freePlay.solved.pictureAria,
        })
      ).querySelectorAll<SVGPathElement>("[data-toned] path[style]"),
    ].map((path) => path.style.fill);
    expect(painted.length).toBeGreaterThan(0);
    expect(painted.sort()).toEqual(
      [...new Set((tones ?? "").replaceAll(".", ""))]
        .map((tone) => `var(--tone-${tone})`)
        .sort(),
    );
    expect(fetchMock).not.toHaveBeenCalled();
  });
});
