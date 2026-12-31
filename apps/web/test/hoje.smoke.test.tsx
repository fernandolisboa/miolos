import { GAMES } from "@miolos/core";
import { formatElapsed, messages, playRoutes, routes } from "@miolos/play/i18n";
import {
  writePlayRecord,
  type NonogramPlayRecord,
  type SudokuPlayRecord,
  type TermoPlayRecord,
} from "@miolos/play/play/play-record";
import { render, screen, within } from "@testing-library/react";
import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { HubStreak } from "../app/hub-streak";
import HojePage from "../app/page";
import { ogCopy } from "../src/og/copy";
import { bodyOf, decl, stylesheet } from "./css-source";
import { shownCards, tileFor } from "./hub-tile";

const DATE = "2026-07-31";
const ELAPSED_MS = 512_000;
const ELAPSED = formatElapsed(ELAPSED_MS);

const DIGITS = [1, 2, 3, 4, 5, 6, 7, 8, 9] as const;

function concludedSudoku(
  overrides: Partial<SudokuPlayRecord> = {},
): SudokuPlayRecord {
  return {
    v: 1,
    game: "sudoku",
    date: DATE,
    entries: Array.from({ length: 81 }, () => null),
    grid: Array.from({ length: 9 }, () => DIGITS).flat(),
    elapsedMs: ELAPSED_MS,
    hintsUsed: 0,
    concluded: true,
    pendingSync: false,
    syncOutcome: "recorded",
    ...overrides,
  };
}

const NONOGRAM_ELAPSED_MS = 623_000;
const NONOGRAM_ELAPSED = formatElapsed(NONOGRAM_ELAPSED_MS);

function concludedNonogram(
  overrides: Partial<NonogramPlayRecord> = {},
): NonogramPlayRecord {
  return {
    v: 1,
    game: "nonogram",
    date: DATE,
    size: 5,
    entries: Array.from({ length: 25 }, () => null),
    grid: Array.from({ length: 25 }, (_unused, index) =>
      index % 3 === 0 ? 1 : 0,
    ),
    elapsedMs: NONOGRAM_ELAPSED_MS,
    hintsUsed: 0,
    concluded: true,
    pendingSync: false,
    syncOutcome: "recorded",
    ...overrides,
  };
}

type Tiles = TermoPlayRecord["guesses"][number]["tiles"];
const TERMO_MISS: Tiles = ["absent", "present", "absent", "absent", "present"];
const TERMO_WIN: Tiles = [
  "correct",
  "correct",
  "correct",
  "correct",
  "correct",
];

function wonTermo(overrides: Partial<TermoPlayRecord> = {}): TermoPlayRecord {
  return {
    v: 1,
    game: "termo",
    date: DATE,
    guesses: [
      { guess: "cafes", tiles: [...TERMO_MISS] },
      { guess: "praga", tiles: [...TERMO_WIN] },
    ],
    answer: "praga",
    outcome: "won",
    elapsedMs: 188_000,
    hintsUsed: 0,
    concluded: true,
    pendingSync: false,
    syncOutcome: "recorded",
    ...overrides,
  };
}

const lostTermo = () =>
  wonTermo({
    guesses: "abcdef".split("").map((letter) => ({
      guess: letter.repeat(5),
      tiles: [...TERMO_MISS],
    })),
    outcome: "lost",
  });

const cardFor = tileFor;

let fetchMock: ReturnType<typeof vi.fn>;

beforeEach(() => {
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(new Date(`${DATE}T12:00:00Z`));
  window.localStorage.clear();

  vi.stubEnv("NEXT_PUBLIC_API_URL", "https://api.example.test");
  fetchMock = vi.fn(() =>
    Promise.resolve(
      new Response(JSON.stringify({ error: "no-session" }), { status: 401 }),
    ),
  );
  vi.stubGlobal("fetch", fetchMock);
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
  vi.useRealTimers();
  vi.restoreAllMocks();
});

describe("Hoje page", () => {
  it("renders the masthead, meta line and streak from the messages module", () => {
    render(<HojePage />);

    expect(screen.getByText(messages.brand.wordmark)).toBeInTheDocument();
    expect(
      screen.getByText(messages.hoje.completedOfTotal(0, GAMES.length)),
    ).toBeInTheDocument();
    expect(screen.getByText(messages.hoje.streak.label)).toBeInTheDocument();
  });

  it("never leaves the year alone on a line of the date (T-WEB-S2722)", () => {
    vi.setSystemTime(new Date("2026-12-31T12:00:00Z"));
    render(<HojePage />);

    const date = screen.getByText(/^31 de dezembro de/);
    expect(date.textContent).toBe("31 de dezembro de\u00a02026");
    expect(date.parentElement?.textContent).toBe(
      "quinta-feira, 31 de dezembro de\u00a02026",
    );
    expect(
      decl(bodyOf(stylesheet("app/page.module.css"), ".dateRest"), "display"),
    ).toBe("inline-block");
  });

  it("renders all five game cards pending, with copy from the messages module", () => {
    render(<HojePage />);
    for (const game of GAMES) {
      const copy = messages.games[game];
      const card = within(cardFor(game));
      expect(card.getByText(copy.name)).toBeInTheDocument();
      expect(card.getByText(copy.kicker)).toBeInTheDocument();
      expect(card.getByText(copy.description)).toBeInTheDocument();
    }
    expect(screen.getAllByText(messages.hoje.playCta)).toHaveLength(
      GAMES.length,
    );
    expect(screen.getAllByText(messages.hoje.playCtaShort)).toHaveLength(
      GAMES.length,
    );
  });

  it("renders the secondary links from the messages module", () => {
    render(<HojePage />);
    for (const label of [
      messages.hoje.links.freePlay,
      messages.hoje.links.archive,
    ]) {
      expect(screen.getByText(label)).toBeInTheDocument();
    }
  });

  it("reserves both dormant ad-slot placements at their final heights", () => {
    const { container } = render(<HojePage />);
    const desktop = container.querySelector<HTMLElement>(
      '[data-ad-placement="hub-desktop"]',
    );
    const mobile = container.querySelector<HTMLElement>(
      '[data-ad-placement="hub-mobile"]',
    );
    expect(desktop).not.toBeNull();
    expect(mobile).not.toBeNull();
    expect(desktop?.style.minHeight).toBe("60px");
    expect(mobile?.style.minHeight).toBe("64px");
  });

  it("never uses the frames' streak labels (amendment table: sequência)", () => {
    const { container } = render(<HojePage />);
    expect(container.textContent).not.toContain("dias seguidos");
  });
});

describe("the hub's done/pending tiles (T-WEB-S16)", () => {
  it("links exactly the games that have a play route, and nothing else", () => {
    render(<HojePage />);

    expect(Object.keys(playRoutes).length).toBeGreaterThan(0);
    for (const game of GAMES) {
      const cta = within(cardFor(game))
        .getByText(messages.hoje.playCta)
        .closest("a");
      expect(cta).toHaveAttribute("href", playRoutes[game]);
    }
  });

  it("renders a concluded game as a Feito chip plus its own tabular result", () => {
    writePlayRecord(concludedSudoku());

    render(<HojePage />);

    const card = within(cardFor("sudoku"));
    expect(card.getByText(messages.hoje.done)).toBeInTheDocument();

    expect(card.getByText(ELAPSED)).toBeInTheDocument();
    expect(card.queryByText(messages.hoje.playCta)).not.toBeInTheDocument();

    expect(cardFor("sudoku")).toHaveAttribute("data-hub-done", "sudoku");
    expect(
      shownCards().filter((shown) =>
        within(shown).queryByText(messages.hoje.playCta),
      ),
    ).toHaveLength(GAMES.length - 1);
    expect(
      screen.getByText(messages.hoje.completedOfTotal(1, GAMES.length)),
    ).toBeInTheDocument();
  });

  it("keeps the done card navigable, where the frame draws an inert span", () => {
    writePlayRecord(concludedSudoku());

    render(<HojePage />);

    const link = within(cardFor("sudoku")).getByLabelText(
      messages.hoje.doneAria(messages.games.sudoku.name, ELAPSED),
      { exact: false },
    );
    expect(link).toHaveAttribute("href", routes.sudoku);
  });

  it("keeps a PLAYED game out of the meta line's count (T-WEB-S80)", () => {
    writePlayRecord(concludedSudoku());
    writePlayRecord(lostTermo());

    render(<HojePage />);

    expect(
      screen.getByText(messages.hoje.completedOfTotal(1, GAMES.length)),
    ).toBeInTheDocument();
  });

  it("counts a WON termo, which publishes no duration at all", () => {
    writePlayRecord(concludedSudoku());
    writePlayRecord(wonTermo());

    render(<HojePage />);

    expect(
      screen.getByText(messages.hoje.completedOfTotal(2, GAMES.length)),
    ).toBeInTheDocument();
  });

  it("understates rather than guesses: a part-played record reads pending", () => {
    writePlayRecord(concludedSudoku({ concluded: false, grid: undefined }));

    render(<HojePage />);

    const card = within(cardFor("sudoku"));
    expect(card.queryByText(messages.hoje.done)).not.toBeInTheDocument();
    expect(card.getByText(messages.hoje.playCta)).toBeInTheDocument();
    expect(
      screen.getByText(messages.hoje.completedOfTotal(0, GAMES.length)),
    ).toBeInTheDocument();
  });
});

describe("the Nonogram tile, activated (T-WEB-S55)", () => {
  it("gives the pending card a real href, where it had none", () => {
    render(<HojePage />);

    const cta = within(cardFor("nonogram"))
      .getByText(messages.hoje.playCta)
      .closest("a");
    expect(cta).toHaveAttribute("href", routes.nonogram);
  });

  it("keeps the concluded card navigable back to its conclusion", () => {
    writePlayRecord(concludedNonogram());

    render(<HojePage />);

    const link = within(cardFor("nonogram")).getByLabelText(
      messages.hoje.doneAria(messages.games.nonogram.name, NONOGRAM_ELAPSED),
      { exact: false },
    );
    expect(link).toHaveAttribute("href", routes.nonogram);
    expect(
      screen.getByText(messages.hoje.completedOfTotal(1, GAMES.length)),
    ).toBeInTheDocument();
  });
});

describe("the Termo tile, activated (T-WEB-S101)", () => {
  it("gives the pending card a real href, where it had none", () => {
    render(<HojePage />);

    const cta = within(cardFor("termo"))
      .getByText(messages.hoje.playCta)
      .closest("a");
    expect(cta).toHaveAttribute("href", routes.termo);
  });

  it("renders a WON termo as a done link, with no duration (T-WEB-S80)", () => {
    writePlayRecord(wonTermo());

    render(<HojePage />);

    const card = within(cardFor("termo"));
    const link = card.getByLabelText(
      messages.hoje.completedAria(messages.games.termo.name),
      { exact: false },
    );
    expect(link).toHaveAttribute("href", routes.termo);
    expect(card.getByText(messages.hoje.done)).toBeInTheDocument();
    expect(card.queryByText(messages.hoje.playCta)).not.toBeInTheDocument();

    expect(cardFor("termo").textContent).not.toMatch(/\d{2}:\d{2}/);
    expect(
      screen.getByText(messages.hoje.completedOfTotal(1, GAMES.length)),
    ).toBeInTheDocument();
  });

  it("renders a LOST termo as a played link, never the play CTA (T-WEB-S80)", () => {
    writePlayRecord(lostTermo());

    render(<HojePage />);

    const card = within(cardFor("termo"));
    const link = card.getByLabelText(
      messages.hoje.playedAria(messages.games.termo.name),
      { exact: false },
    );
    expect(link).toHaveAttribute("href", routes.termo);

    expect(card.getByText(messages.hoje.played)).toBeInTheDocument();
    expect(card.queryByText(messages.hoje.done)).not.toBeInTheDocument();
    expect(card.queryByText(messages.hoje.playCta)).not.toBeInTheDocument();
    expect(cardFor("termo").textContent).not.toMatch(/\d{2}:\d{2}/);

    expect(
      screen.getByText(messages.hoje.completedOfTotal(0, GAMES.length)),
    ).toBeInTheDocument();
  });
});

describe("the hub's first paint (T-WEB-S17)", () => {
  it("paints every card pending, without reading storage or the clock", () => {
    writePlayRecord(concludedSudoku());
    const readStorage = vi.spyOn(Storage.prototype, "getItem");
    const clock = vi.spyOn(Date, "now");

    const markup = renderToStaticMarkup(<HojePage />);

    expect(readStorage).not.toHaveBeenCalled();
    expect(clock).not.toHaveBeenCalled();
    expect(markup).toContain(messages.hoje.completedOfTotal(0, GAMES.length));
    expect(markup).not.toContain(`>${messages.hoje.done}<`);
    expect(markup).not.toContain(ELAPSED);
  });

  it("reserves one box for the pending button and for the done stamp", () => {
    const css = stylesheet("app/page.module.css");

    expect(decl(bodyOf(css, ".card"), "--cta-box-min-height")).toBe("38px");
    expect(decl(bodyOf(css, ".cta"), "min-height")).toBe(
      "var(--cta-box-min-height)",
    );
    expect(decl(bodyOf(css, ".done"), "min-height")).toBe(
      "var(--cta-box-min-height)",
    );

    const mobile = bodyOf(css, "@media (max-width: 48em)");
    expect(decl(bodyOf(mobile, ".card"), "--cta-box-min-height")).toBe(
      "var(--touch-target-min)",
    );
  });
});

describe("the hub's first paint stays fetch-free (T-WEB-S127)", () => {
  it("renders the server markup without storage, clock or fetch", () => {
    const readStorage = vi.spyOn(Storage.prototype, "getItem");
    const clock = vi.spyOn(Date, "now");

    const markup = renderToStaticMarkup(<HojePage />);

    expect(readStorage).not.toHaveBeenCalled();
    expect(clock).not.toHaveBeenCalled();
    expect(fetchMock).not.toHaveBeenCalled();

    expect(markup).toContain(messages.hoje.streak.label);
    expect(markup).not.toContain(messages.hoje.streak.aria(0));
  });

  it("control: the island's mount effect does fire the same spy", async () => {
    render(<HubStreak />);

    await Promise.resolve();
    await Promise.resolve();

    expect(fetchMock).toHaveBeenCalledWith("https://api.example.test/streak", {
      credentials: "include",
    });
  });
});

describe("the hub masthead names the product and says what it is (T-WEB-S751)", () => {
  it("keeps the heading's name to the wordmark, then the tagline and the sign-off, built from the same strings as the metadata", () => {
    render(<HojePage />);

    const heading = screen.getByRole("heading", {
      level: 1,
      name: messages.brand.wordmark,
    });
    expect(heading.querySelector("svg")).toHaveAttribute("aria-hidden", "true");
    expect(screen.getByText(messages.brand.tagline)).toBeInTheDocument();
    expect(screen.getByText(messages.brand.signOff)).toBeInTheDocument();

    expect(messages.meta.title).toBe(
      "Miolos — puzzles de raciocínio, novos todo dia",
    );
    expect(messages.meta.description).toBe(
      "Termo, Cruzadinha, Sudoku, Nonogram, Binairo, Rainhas e Campo Minado. Um puzzle novo de cada jogo, todo dia, igual para todo mundo. Grátis e sem cadastro.",
    );
    expect(ogCopy.siteTagline.toLowerCase()).toBe(`${messages.brand.tagline}.`);
  });
});
