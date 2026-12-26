import type { DailyPuzzleResponse, Game } from "@miolos/core";
import { generateQueens } from "@miolos/games/queens";
import { generateDailySudoku } from "@miolos/games/sudoku";
import { messages } from "@miolos/play/i18n";
import { minesweeperMessages } from "@miolos/play/minesweeper/messages";
import { DAY_GAMES } from "@miolos/play/play/day-games";
import type { SudokuDigit } from "@miolos/play/sudoku/state";
import { dark, light } from "@miolos/ui/tokens";
import { fireEvent, screen, within } from "@testing-library/react-native";
import { router } from "expo-router";

import { copy } from "../src/copy";
import { mix } from "../src/theme";
import { aDay, NOON_TODAY, TODAY } from "./a-day";
import { held, never, reply } from "./api";
import { cell, measure, openDaily, write } from "./open-daily";
import { answers, felt, flat, hidden, inks, wait } from "./open-screen";
import { digitKey, press, wrongDigit } from "./sudoku-helpers";

jest.setTimeout(60_000);

type NewDaily = Exclude<Game, "termo" | "binairo">;

const seeded = { seed: 488, weekday: 1 } as const;
const sudoku = generateDailySudoku(seeded);
const queens = generateQueens(seeded);
const crowns = queens.solution.flatMap((v, i) => (v === 1 ? [i] : []));
const cellsOf = (count: number, ...filled: number[]): (0 | 1)[] =>
  Array.from({ length: count }, (_, i) => (filled.includes(i) ? 1 : 0));

const givens = sudoku.solution as readonly SudokuDigit[];
const digit = async (at: number) => {
  await fireEvent.press(cell(at));
  await press(digitKey(sudoku.solution[at]!));
};
const tap = (id: string) =>
  fireEvent(screen.getByTestId(id), "accessibilityTap");

const mines: Extract<DailyPuzzleResponse, { game: "minesweeper" }> = {
  game: "minesweeper",
  date: TODAY,
  rows: 16,
  columns: 10,
  // Two corners walled off from the opening.
  mines: cellsOf(160, 8, 18, 19, 148, 149, 158),
  start: 0,
};

const picture = (rows: number[][], cols: number[][]) =>
  ({
    game: "nonogram",
    date: TODAY,
    size: 5,
    clues: { size: 5, rows, cols },
  }) as const;

// Each board is two moves from its end.
const BOARDS: Record<
  NewDaily,
  {
    readonly puzzle: Parameters<typeof openDaily>[0];
    readonly progress: readonly [before: string, half: string];
    readonly written: number;
    readonly first: () => Promise<unknown>;
    readonly last: () => Promise<unknown>;
    readonly ticks: number;
    readonly sent: object;
    readonly why?: string;
    readonly miss?: readonly [at: number, () => Promise<unknown>];
  }
> = {
  crossword: {
    puzzle: {
      game: "crossword",
      date: TODAY,
      grid: Array.from({ length: 5 }, (_, row) =>
        Array.from({ length: 5 }, (_unused, col) =>
          row === 0 ? (["o", "i"][col] ?? null) : null,
        ),
      ),
      clues: [
        {
          number: 1,
          direction: "across",
          row: 0,
          col: 0,
          length: 2,
          clue: "Como se cumprimenta",
        },
      ],
    },
    progress: ["0 de 2", "1 de 2"],
    written: 0,
    first: () => tap("key-o"),
    last: async () => {
      await fireEvent.press(cell(1));
      await tap("key-i");
    },
    ticks: 1,
    sent: { grid: ["o", "i", ...Array.from({ length: 23 }, () => null)] },
    why: "Uma letra da pista 1 horizontal: linha 1, coluna 1.",
    miss: [0, () => tap("key-q")],
  },
  sudoku: {
    puzzle: {
      game: "sudoku",
      date: TODAY,
      tier: sudoku.tier,
      givens: givens.map((v, i) => (i < 2 ? 0 : v)),
    },
    progress: ["Fácil · 79 de 81", "Fácil · 80 de 81"],
    written: 0,
    first: () => digit(0),
    last: () => digit(1),
    ticks: 1,
    sent: { grid: sudoku.solution },
    why: "Na linha 1, coluna 1, só o 9 cabe: a linha, a coluna e o bloco já têm os outros números.",
    miss: [
      0,
      async () => {
        await fireEvent.press(cell(0));
        await press(digitKey(wrongDigit(sudoku.solution[0]!)));
      },
    ],
  },
  nonogram: {
    puzzle: picture([[2], [], [], [], []], [[1], [1], [], [], []]),
    progress: ["5 × 5 · 0 de 2", "5 × 5 · 1 de 2"],
    written: 0,
    first: () => write(0, "fill"),
    last: () => write(1, "fill"),
    ticks: 1,
    sent: { grid: cellsOf(25, 0, 1) },
    why: "A linha 2 não tem números, então a célula da coluna 1 fica marcada.",
    miss: [6, () => write(6, "fill")],
  },
  queens: {
    puzzle: {
      game: "queens",
      date: TODAY,
      size: queens.size,
      regions: [...queens.regions],
    },
    progress: [
      `${queens.size} × ${queens.size} · 0 de ${queens.size}`,
      `${queens.size} × ${queens.size} · ${queens.size - 1} de ${queens.size}`,
    ],
    written: crowns[0]!,
    first: async () => {
      for (const at of crowns.slice(0, -1)) {
        await write(at, "queen");
      }
    },
    last: () => write(crowns.at(-1)!, "queen"),
    ticks: queens.size - 1,
    sent: { grid: cellsOf(queens.size ** 2, ...crowns) },
    why: "Na região 3, só a casa da linha 1, coluna 6 ainda pode ter rainha.",
    miss: [0, () => write(0, "queen")],
  },
  minesweeper: {
    puzzle: mines,
    progress: ["6 minas", "6 minas"],
    written: 9,
    first: () => tap("cell-9"),
    last: () => tap("cell-159"),
    ticks: 1,
    sent: { hit: null },
  },
};
const GAMES = DAY_GAMES.filter((game): game is NewDaily => game in BOARDS);

const label = (at: number) => cell(at).props.accessibilityLabel as string;
const said = (name: string) => new RegExp(`^${name} (concluído|jogado)`);

beforeEach(() => {
  jest.useFakeTimers({ now: NOON_TODAY });
  jest.clearAllMocks();
});

afterEach(() => {
  jest.useRealTimers();
});

describe.each(GAMES)("the daily %s", (game) => {
  const { puzzle, progress, written, first, last, ticks, sent, why } =
    BOARDS[game];
  const { name } = messages.games[game];

  it("T-MOB-S1200 plays to the end, sends the game and shows its time", async () => {
    const daily = await openDaily(puzzle);
    await measure();
    expect(screen.getByText(progress[0])).toBeOnTheScreen();
    await wait(12_000);
    expect(screen.getByRole("timer")).toHaveTextContent("00:12");
    await first();
    expect(screen.getByText(progress[1])).toBeOnTheScreen();
    expect(felt.mock.calls).toEqual(Array(ticks).fill(["tick"]));
    await last();
    expect(felt).toHaveBeenLastCalledWith("won");
    expect(screen.queryByText("Concluído")).toBeNull();
    await wait(3_000);

    const words = `${name} concluído em 00:12, sem dicas`;
    expect(screen.getByText("Concluído")).toBeOnTheScreen();
    expect(screen.getByLabelText(words)).toBeOnTheScreen();
    expect(daily.said()).toContain(words);
    expect(screen.getByLabelText("sequência de 3 dias")).toBeOnTheScreen();
    expect(daily.api.to("/telemetry")).toMatchObject([
      { body: { event: "puzzle_started", properties: { game, date: TODAY } } },
    ]);
    expect(daily.api.to("/completions").map(({ body }) => body)).toEqual([
      { game, date: TODAY, elapsedMs: 12_000, hintsUsed: 0, ...sent },
    ]);
    await fireEvent.press(
      screen.getByRole("link", { name: "Voltar para Hoje" }),
    );
    expect(router.dismissTo).toHaveBeenLastCalledWith("/");
  });

  it("T-MOB-S1201 reopens where it was without a buzz, and still when it is done", async () => {
    const { close, reopen } = await openDaily(puzzle);
    await measure();
    const blank = label(written);
    await first();
    const filled = label(written);
    expect(filled).not.toBe(blank);
    await close();
    felt.mockClear();

    const again = await reopen();
    await measure();
    expect(label(written)).toBe(filled);
    expect(screen.getByText(progress[1])).toBeOnTheScreen();
    expect(felt).not.toHaveBeenCalled();
    await last();
    expect(felt.mock.calls).toEqual([["won"]]);
    await wait(3_000);
    await again.close();
    felt.mockClear();

    const done = await reopen();
    expect(screen.getByText("Concluído")).toBeOnTheScreen();
    expect(screen.queryByTestId("board-well")).toBeNull();
    expect(screen.queryByTestId(/^stamp-flourish/, hidden)).toBeNull();
    expect(done.said().filter((text) => said(name).test(text))).toEqual([]);
    expect(felt).not.toHaveBeenCalled();
  });

  it("T-MOB-S1202 waits on an empty board, and keeps open rules open when the puzzle lands", async () => {
    const answer = held();
    await openDaily(puzzle, { [`/daily/${game}`]: answer.route });
    await measure();
    expect(screen.getByText(copy.daily.loading)).toBeOnTheScreen();
    expect(screen.getByTestId("board-card", hidden)).toHaveProp(
      "aria-hidden",
      true,
    );
    expect(screen.queryByTestId(/^cell-/, hidden)).toBeNull();
    expect(screen.queryAllByTestId("keyface-q", hidden)).toHaveLength(
      game === "crossword" ? 1 : 0,
    );
    expect(screen.queryByTestId("keyface-q")).toBeNull();
    expect(screen.queryByText(messages.play.hint.short, hidden) === null).toBe(
      game === "minesweeper",
    );

    await press(messages.play.rulesAria);
    const rules =
      game === "minesweeper"
        ? copy.minesweeper.rules
        : messages.games[game].play.rules;
    answer.resolve(reply(200, puzzle));
    await wait();
    await measure();
    expect(screen.getByText(progress[0], hidden)).toBeOnTheScreen();
    expect(screen.queryByText(copy.daily.loading, hidden)).toBeNull();
    expect(screen.getByText(rules)).toBeOnTheScreen();
    await fireEvent.press(screen.getByTestId("rules-backdrop", hidden));
    expect(screen.queryByText(rules)).toBeNull();
  });

  it("T-MOB-S1203 deals no board and starts no game when it was done elsewhere", async () => {
    const { api } = await openDaily(puzzle, {
      "/day": answers(aDay(TODAY, { [game]: { status: "completed" } })),
    });
    expect(
      screen.getByRole("header", { name: "Este você já fez." }),
    ).toBeOnTheScreen();
    expect(screen.queryByTestId("board-well")).toBeNull();
    await jest
      .requireActual<typeof import("@miolos/play/session/bootstrap")>(
        "@miolos/play/session/bootstrap",
      )
      .ensureSession();
    await wait();
    expect(api.to("/telemetry")).toEqual([]);
  });

  it("T-MOB-S1204 asks how many hints are free, and gives one with its reason, only when the game has hints", async () => {
    const { api, said: spoken } = await openDaily(puzzle, {
      "/hints": answers({ freeHintsPerPuzzle: 5 }),
    });
    await measure();
    const hinted = game !== "minesweeper";
    expect(api.to("/hints")).toHaveLength(hinted ? 1 : 0);
    const hint = screen.queryByLabelText(messages.play.hint.available(5));
    expect(hint !== null).toBe(hinted);
    if (hint !== null) {
      await fireEvent.press(hint);
      expect(
        screen.getByLabelText(messages.play.hint.available(4)),
      ).toBeOnTheScreen();
      expect(spoken().at(-1)).toBe(why);
    }
  });
});

describe.each(GAMES.filter((game) => game !== "minesweeper"))(
  "the edits of the daily %s",
  (game) => {
    it("T-MOB-S1214 undoes, redoes and starts over", async () => {
      const { puzzle, progress, first } = BOARDS[game];
      const [before, half] = progress;
      const { undo, redo, reset } = messages.play;
      const button = (name: string) =>
        fireEvent.press(screen.getByRole("button", { name }));
      await openDaily(puzzle);
      await measure();
      await first();
      await button(undo);
      expect(screen.queryByText(half)).toBeNull();
      await button(redo);
      expect(screen.getByText(half)).toBeOnTheScreen();
      await button(reset.label);
      await button(reset.label);
      expect(screen.getByText(before)).toBeOnTheScreen();
    });

    it("T-MOB-S1215 marks a mistake once the player turns that on", async () => {
      const { puzzle, miss } = BOARDS[game];
      const [at, move] = miss!;
      const wrong = messages.play.wrongCell("");
      await openDaily(puzzle);
      await measure();
      await move();
      expect(label(at)).not.toContain(wrong);
      await fireEvent.press(screen.getByRole("button", { name: "Ajustes" }));
      await fireEvent.press(
        screen.getByRole("switch", { name: "Mostrar erros" }),
      );
      expect(screen.getByTestId(`cell-${at}`, hidden)).toHaveProp(
        "accessibilityLabel",
        expect.stringContaining(wrong),
      );
    });
  },
);

describe("Cruzadinha", () => {
  it("T-MOB-S1216 waits on the 7 by 7 board of the day", async () => {
    await openDaily(BOARDS.crossword.puzzle, { "/daily/crossword": never });
    await measure();
    const tiles = screen
      .getByTestId("board-card", hidden)
      .queryAll(
        (view) =>
          view.type === "View" &&
          flat(view).backgroundColor === light.paperTint,
      );
    expect(tiles).toHaveLength(49);
  });
});

it.each([
  ["queens", "waiting-cell", 64],
  ["nonogram", /^clues-row-/, 10],
] as const)(
  "T-MOB-S1216a the daily %s waits at the day's usual size",
  async (game, part, count) => {
    await openDaily(BOARDS[game].puzzle, { [`/daily/${game}`]: never });
    await measure();
    expect(screen.getAllByTestId(part, hidden)).toHaveLength(count);
  },
);

describe("Campo Minado", () => {
  const { played } = messages.games.minesweeper.conclusion;

  it.each([
    ["light", light],
    ["dark", dark],
  ] as const)(
    "T-MOB-S1205 a mine ends the day with the site's words, and stays lost (%s)",
    async (theme, palette) => {
      const lost = await openDaily(mines, {}, { theme });
      await measure();
      await tap("cell-148");
      await wait(1_000);
      expect(felt.mock.calls).toEqual([["wrong"]]);
      expect(lost.said()).toContain(played.aria);
      expect(lost.api.to("/completions")[0]!.body).toMatchObject({ hit: 148 });
      expect(inks()).toEqual([
        [played.label, palette.ink, 30],
        [played.detail, palette.ink, 22],
        ["Campo Minado · 25 de dezembro de 2026", palette.ink2, 13],
        ["3", palette.accentApp, 30],
        ["dias de sequência — mantida por hoje.", palette.ink, 13],
        ["Voltar para Hoje", palette.paperDesk, 14],
      ]);
      expect(
        screen.getByTestId("stamp-flourish-lost", hidden),
      ).toBeOnTheScreen();
      await lost.close();
      felt.mockClear();

      const again = await lost.reopen();
      expect(screen.getByText(played.detail)).toBeOnTheScreen();
      expect(screen.queryByTestId(/^stamp-flourish/, hidden)).toBeNull();
      expect(again.said()).not.toContain(played.aria);
      expect(felt).not.toHaveBeenCalled();
    },
  );

  it("T-MOB-S1206 opens the start by itself, and has no undo and no new game", async () => {
    await openDaily(mines);
    await measure();
    expect(label(0)).toBe("linha 1, coluna 1: vazia");
    expect(label(9)).toBe("linha 1, coluna 10: fechada");
    const { play } = messages;
    for (const name of [
      play.undo,
      play.redo,
      play.reset.label,
      messages.games.minesweeper.play.reset.label,
    ]) {
      expect(screen.queryByRole("button", { name })).toBeNull();
    }
    expect(screen.getByRole("button", { name: "Ajustes" })).toBeOnTheScreen();
  });

  it("T-MOB-S1207 marks with the flag, and counts it", async () => {
    await openDaily(mines);
    await measure();
    await press(minesweeperMessages.tap.flag);
    await tap("cell-148");
    expect(label(148)).toBe("linha 15, coluna 9: bandeira");
    expect(screen.getByText("5 minas")).toBeOnTheScreen();
    await write(148, "unflag");
    expect(screen.getByText("6 minas")).toBeOnTheScreen();
  });

  it.each([
    ["light", light],
    ["dark", dark],
  ] as const)(
    "T-MOB-S1208 waits on a covered field, in the place the board takes (%s)",
    async (theme, palette) => {
      const answer = held();
      await openDaily(mines, { "/daily/minesweeper": answer.route }, { theme });
      await measure();
      const faces = screen.getByTestId("faces", hidden).children;
      expect(faces).toHaveLength(160);
      expect(faces[159]).toBeEmptyElement();
      const face = flat(faces[159] as Parameters<typeof flat>[0]);
      expect(face).toMatchObject({
        backgroundColor: palette.cellCover,
        borderTopColor: mix("white", palette.cellCover, 0.4),
      });
      const note = screen.getByText(copy.daily.loading);
      expect(flat(note).color).toBe(palette.ink2);
      expect(flat(note.parent!)).toMatchObject({
        backgroundColor: palette.paperCard,
      });
      const card = () => screen.getByTestId("board-card", hidden);
      const { flag } = minesweeperMessages.tap;
      expect(screen.getByLabelText(flag, hidden)).toBeOnTheScreen();
      expect(screen.queryByLabelText(flag)).toBeNull();
      const { width } = flat(card());

      answer.resolve(reply(200, mines));
      await wait();
      await measure();
      expect(flat(card()).width).toBe(width);
      expect(card()).toHaveProp("aria-hidden", false);
      expect(screen.getByLabelText(flag)).toBeOnTheScreen();
    },
  );
});

describe("Nonogram", () => {
  it("T-MOB-S1209 says a puzzle with no solution has not come yet", async () => {
    const broken = picture([[5], [], [], [], []], [[], [], [], [], []]);
    const { said: spoken } = await openDaily(broken, {
      "/day": answers(aDay(TODAY, { nonogram: { status: "completed" } })),
    });
    const { title, body, cta } = messages.games.nonogram.play.unavailable;
    expect(screen.getByRole("header", { name: title })).toBeOnTheScreen();
    expect(screen.getByText(body)).toBeOnTheScreen();
    expect(spoken().at(-1)).toBe(title);
    expect(screen.queryByTestId("board-well")).toBeNull();
    await fireEvent.press(
      within(screen.getByTestId("message-card")).getByRole("link", {
        name: cta,
      }),
    );
    expect(router.dismissTo).toHaveBeenLastCalledWith("/");
  });
});
