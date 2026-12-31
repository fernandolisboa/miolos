import {
  formatElapsed,
  formatLongDate,
  formatMonth,
  formatMonthShort,
  messages,
} from "@miolos/play/i18n";
import {
  writePlayRecord,
  type SudokuPlayRecord,
  type TermoPlayRecord,
} from "@miolos/play/play/play-record";
import { CLASSIC_LAYOUT } from "@miolos/games/sudoku";
import { NO_MISTAKES } from "@miolos/play/play/mistakes";
import { noteDigits } from "@miolos/play/sudoku/notes";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { CalendarPicker } from "../app/arquivo/calendar-picker";
import { ArchiveDayView } from "../app/arquivo/day-view";
import { DoneRow, HubCardAction } from "../app/hub-day-state";
import HojePage from "../app/page";
import { Controls } from "../src/binairo/controls";
import { Switch } from "../src/components/switch";
import { CrosswordFreeScreen } from "../src/free-play/crossword-free-screen";
import { TuckedGames } from "../src/hub/use-tucked";
import { Board } from "../src/sudoku/board";
import { Keypad } from "../src/sudoku/keypad";
import { jsonResponse, urlOf } from "./fetch-stub";
import { flushGeneration } from "./free-generation";

const DATE = "2026-07-31";
const API_URL = "https://api.example.test";
const MS = 222_000;
const DIGITS = [1, 2, 3, 4, 5, 6, 7, 8, 9] as const;

const sudokuDone: SudokuPlayRecord = {
  v: 1,
  game: "sudoku",
  date: DATE,
  entries: Array.from({ length: 81 }, () => null),
  grid: Array.from({ length: 9 }, () => DIGITS).flat(),
  elapsedMs: MS,
  hintsUsed: 0,
  concluded: true,
  pendingSync: false,
  syncOutcome: "recorded",
};

const termoDone: TermoPlayRecord = {
  v: 1,
  game: "termo",
  date: DATE,
  guesses: [
    {
      guess: "praga",
      tiles: ["correct", "correct", "correct", "correct", "correct"],
    },
  ],
  answer: "praga",
  outcome: "won",
  elapsedMs: MS,
  hintsUsed: 0,
  concluded: true,
  pendingSync: false,
  syncOutcome: "recorded",
};

const link = () => screen.getByRole("link");

beforeEach(() => {
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(new Date(`${DATE}T12:00:00Z`));
  window.localStorage.clear();
  vi.stubEnv("NEXT_PUBLIC_API_URL", API_URL);
  vi.stubGlobal(
    "fetch",
    vi.fn((input: RequestInfo | URL) =>
      Promise.resolve(
        urlOf(input) === `${API_URL}/stats`
          ? jsonResponse(200, stats())
          : jsonResponse(401, { error: "no-session" }),
      ),
    ),
  );
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
  vi.useRealTimers();
});

function stats(): unknown {
  const timed = {
    solved: 0,
    bestMs: null,
    averageMs: null,
    averageSampleCount: 0,
    histogram: [0, 0, 0, 0, 0, 0],
  };
  return {
    date: DATE,
    binairo: timed,
    sudoku: timed,
    nonogram: timed,
    crossword: timed,
    queens: timed,
    minesweeper: timed,
    termo: { solved: 1, distribution: [0, 0, 0, 1, 0, 0, 0] },
    perfectDays: 0,
    todayTermoGuesses: 4,
  };
}

describe("a door is named by the words on it (T-WEB-S2673)", () => {
  it("reads kicker, title and lead", () => {
    render(<HojePage />);
    const { links } = messages.hoje;
    for (const name of [
      `${links.freePlayKicker} ${links.freePlay} ${links.freePlayLead}`,
      `${links.archiveKicker} ${links.archive} ${links.archiveLead}`,
    ]) {
      const door = screen.getByRole("link", { name });
      expect(door).not.toHaveAttribute("aria-labelledby");
      expect(door).not.toHaveAttribute("aria-describedby");
    }
  });
});

describe("a done stamp starts its name with the words on it (T-WEB-S2674)", () => {
  const elapsed = formatElapsed(MS);
  const sentence = messages.hoje.doneAria("Sudoku", elapsed);

  it("on the card", () => {
    writePlayRecord(sudokuDone);
    render(<HubCardAction game="sudoku" date={DATE} />);
    expect(link()).toHaveAccessibleName(
      `${messages.hoje.done} ${elapsed}, ${sentence}`,
    );
    expect(link().textContent).toBe(`${messages.hoje.done} ${elapsed}`);
  });

  it("in Feitos hoje", () => {
    writePlayRecord(sudokuDone);
    render(
      <TuckedGames value={new Set(["sudoku"])}>
        <DoneRow game="sudoku" date={DATE} />
      </TuckedGames>,
    );
    expect(link()).toHaveAccessibleName(
      `Sudoku ${elapsed} ${messages.hoje.done}, ${sentence}`,
    );
    expect(link().textContent).toBe(`Sudoku ${elapsed} ${messages.hoje.done}`);
  });

  it("leaves the loading blank out of the name", async () => {
    writePlayRecord(termoDone);
    render(<HubCardAction game="termo" date={DATE} />);
    const done = messages.hoje.done;
    expect(link()).toHaveAccessibleName(
      `${done}, ${messages.hoje.completedAria("Termo")}`,
    );
    expect(link().textContent?.trim()).toBe(done);

    await waitFor(() => {
      expect(link()).toHaveAccessibleName(
        `${done} 4/6, ${messages.hoje.doneGuessesAria("Termo", 4)}`,
      );
    });
  });
});

describe("an archive card's name starts with the words on it (T-WEB-S2675)", () => {
  it("then says where it goes, with the date", () => {
    writePlayRecord(sudokuDone);
    render(<ArchiveDayView date={DATE} games={["sudoku", "binairo"]} />);
    const { sudoku, binairo } = messages.games;
    const { day } = messages.archive;
    const date = formatLongDate(DATE);
    for (const name of [
      `${sudoku.kicker} ${day.done} ${sudoku.name}, ${day.cardAriaDone(sudoku.name, date)}`,
      `${binairo.kicker} ${binairo.name}, ${day.cardAria(binairo.name, date)}`,
    ]) {
      const link = screen.getByRole("link", { name });
      const words = link.textContent?.replace(/\s+/g, " ") ?? "?";
      expect(name.startsWith(`${words},`)).toBe(true);
    }
  });
});

describe("a month in the picker starts its name with the word on it (T-WEB-S2681)", () => {
  it("then spells the month out", () => {
    render(
      <CalendarPicker month="2026-07" months={["2026-07"]}>
        <p />
      </CalendarPicker>,
    );
    fireEvent.click(screen.getByRole("button", { name: formatMonth(DATE) }));
    const month = screen.getByRole("link", {
      name: `${formatMonthShort(DATE)}, ${formatMonth(DATE)}`,
    });
    expect(month.textContent).toBe(formatMonthShort(DATE));
  });
});

describe("a key's digit and a chip's size are in their names (T-WEB-S2676)", () => {
  it("names the Binairo keys by digit and use", () => {
    render(
      <Controls paint={{ kind: "cycle" }} onToggleMode={() => undefined} />,
    );
    const copy = messages.games.binairo.play.controls;
    for (const name of [
      `${copy.zero}, ${copy.zeroAria}`,
      `${copy.one}, ${copy.oneAria}`,
    ]) {
      expect(screen.getByRole("button", { name })).toBeInTheDocument();
    }
  });

  it("names the Cruzadinha size chips by what they show", () => {
    render(<CrosswordFreeScreen deps={{ pickSeed: () => 7 }} />);
    const { size } = messages.freePlay;
    for (const value of [5, 7]) {
      expect(
        screen.getByRole("radio", {
          name: `${size.label}: ${size.option(value)}`,
        }),
      ).toBeInTheDocument();
    }
  });
});

describe("the Cruzadinha's numbers are drawn, its clues are named as listed (T-WEB-S2677)", () => {
  it("keeps the clue number out of a cell's text and name", async () => {
    render(<CrosswordFreeScreen deps={{ pickSeed: () => 7 }} />);
    await flushGeneration();
    const numbers = document.querySelectorAll("[data-cell-index] [data-text]");
    expect(numbers.length).toBeGreaterThan(0);
    for (const number of numbers) {
      expect(number.textContent).toBe("");
      const cell = number.closest("[data-cell-index]");
      expect(cell?.textContent).toBe("");
      expect(cell).toHaveAccessibleName(/^linha \d, coluna \d: vazia$/);
    }
  });

  it("names a listed clue by its text, then its direction", async () => {
    render(<CrosswordFreeScreen deps={{ pickSeed: () => 7 }} />);
    await flushGeneration();
    const items = [...document.querySelectorAll("li button")];
    expect(items.length).toBeGreaterThan(0);
    for (const item of items) {
      const direction = item.closest("ul")?.previousElementSibling?.textContent;
      expect(item).toHaveAccessibleName(
        `${item.textContent ?? ""} · ${direction ?? ""}`,
      );
    }
  });
});

describe("a switch keeps its setting's name (T-WEB-S2678)", () => {
  it("draws the state word outside the name and the text", () => {
    render(
      <>
        <span id="title">Mostrar cronômetro</span>
        <Switch checked labelledBy="title" onToggle={() => undefined}>
          Ligado
        </Switch>
      </>,
    );
    const control = screen.getByRole("switch");
    expect(control).toHaveAccessibleName("Mostrar cronômetro");
    expect(control.textContent).toBe("");
    expect(control.querySelector("[data-text]")).toHaveAttribute(
      "data-text",
      "Ligado",
    );
  });
});

describe("Sudoku's marks do not garble its names (T-WEB-S2679)", () => {
  const empty: number[] = Array.from({ length: 81 }, () => 0);
  const mask = Array.from({ length: 1024 }, (_unused, value) => value).find(
    (value) => noteDigits(value).join() === "1,2,4",
  );

  it("spaces the notes in a cell", () => {
    render(
      <Board
        givens={empty}
        layout={CLASSIC_LAYOUT}
        solution={null}
        entries={empty.map(() => null)}
        mistakes={NO_MISTAKES}
        notes={empty.map((_unused, index) => (index === 0 ? mask! : 0))}
        selected={null}
        locked={null}
        violating={new Set()}
        hintIndex={null}
        spotlight={[]}
        onSelect={() => undefined}
        onMove={() => undefined}
        onDigit={() => undefined}
        onNote={() => undefined}
        onToggleNoting={() => undefined}
        onClear={() => undefined}
        onTapCell={() => undefined}
      />,
    );
    const cell = document.querySelector('[data-cell-index="0"]');
    expect(cell?.textContent?.trim().split(/\s+/)).toEqual(["1", "2", "4"]);
    expect(cell).toHaveAccessibleName(/rascunho 1, 2, 4$/);
  });

  it("draws the count on a key placed too often", () => {
    render(
      <Keypad
        lock={{
          enabled: false,
          locked: null,
          pressDigit: () => undefined,
          pressErase: () => undefined,
          tapCell: () => undefined,
        }}
        grid={empty.map((_unused, index) => (index < 10 ? 5 : 0))}
        noting={false}
        onToggleNoting={() => undefined}
      />,
    );
    const key = screen.getByRole("button", {
      name: messages.games.sudoku.play.keypad.digitOverAria(5, 10),
    });
    expect(key.textContent).toBe("5");
    expect(key.querySelector("[data-text]")).toHaveAttribute("data-text", "10");
  });
});
