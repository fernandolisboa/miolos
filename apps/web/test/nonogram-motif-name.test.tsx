import {
  dailyNonogramResponseSchema,
  type DailyNonogramResponse,
  type DayResponse,
} from "@miolos/core";
import { generateNonogram } from "@miolos/games/nonogram";
import { motifTones } from "@miolos/games/nonogram-colors";
import { messages } from "@miolos/play/i18n";
import { solutionMarks } from "@miolos/play/nonogram/engine";
import type { NonogramMark } from "@miolos/play/nonogram/state";
import {
  playRecordKey,
  type NonogramPlayRecord,
} from "@miolos/play/play/play-record";
import { act, render, screen, waitFor } from "@testing-library/react";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { bodyOf, decl, stylesheet } from "./css-source";
import { PLAY_SRC, withoutComments } from "./ts-source";
import { jsonResponse, urlOf } from "./fetch-stub";

const DATE = "2026-08-01";
const API_URL = "https://api.example.test";

const MOTIF = "MOTIVO-MARCADOR-64";

const SMALL_PUZZLE = generateNonogram(20_260_801, 1);

const SMALL = daily(SMALL_PUZZLE);

function daily(puzzle: {
  readonly size: number;
  readonly clues: unknown;
}): DailyNonogramResponse {
  return dailyNonogramResponseSchema.parse({
    game: "nonogram",
    date: DATE,
    size: puzzle.size,
    clues: puzzle.clues,
  });
}

function solutionOf(fixture: DailyNonogramResponse): readonly NonogramMark[] {
  const marks = solutionMarks(fixture.clues);
  if (marks === null) {
    throw new Error("a published daily solves by construction");
  }
  return marks;
}

const SOLUTION = solutionOf(SMALL);

function concludedRecord(
  overrides: Partial<NonogramPlayRecord> = {},
): NonogramPlayRecord {
  const entries = SOLUTION.map((mark) => (mark === 1 ? 1 : null));
  return {
    v: 1,
    game: "nonogram",
    date: DATE,
    size: SMALL.size,
    entries,
    grid: [...SOLUTION],
    elapsedMs: 272_000,
    hintsUsed: 0,
    concluded: true,
    pendingSync: false,
    syncOutcome: "recorded",
    ...overrides,
  };
}

function dayBody(
  nonogram: DayResponse["games"]["nonogram"],
  date: string = DATE,
): DayResponse {
  return {
    date,
    games: {
      termo: { status: "pending" },
      sudoku: { status: "pending" },
      nonogram,
      binairo: { status: "pending" },
      crossword: { status: "pending" },
      queens: { status: "pending" },
      minesweeper: { status: "pending" },
    },
  };
}

function completedClaim(motifName?: string): DayResponse["games"]["nonogram"] {
  return {
    status: "completed",
    elapsedMs: 272_000,
    hintsUsed: 0,
    ...(motifName === undefined ? {} : { motifName }),
  };
}

function stubApi(day: () => Response) {
  const fetchMock = vi.fn((input: RequestInfo | URL) => {
    if (urlOf(input) === `${API_URL}/day`) {
      return Promise.resolve(day());
    }
    return Promise.resolve(jsonResponse(401, { error: "no-session" }));
  });
  vi.stubGlobal("fetch", fetchMock);
  return fetchMock;
}

async function loadConclusion() {
  return (await import("../src/nonogram/nonogram-conclusion"))
    .NonogramConclusion;
}

async function flush(): Promise<void> {
  await act(async () => {
    await new Promise((resolve) => setTimeout(resolve, 0));
  });
}

function caption(): HTMLElement | null {
  return screen.queryByText(MOTIF);
}

beforeEach(() => {
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(new Date(`${DATE}T12:00:00Z`));
  window.localStorage.clear();
  vi.resetModules();
  vi.stubEnv("NEXT_PUBLIC_API_URL", API_URL);
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
  vi.useRealTimers();
  window.localStorage.clear();
});

describe("the named reveal on the daily conclusion (T-WEB-S323)", () => {
  it("captions the picture with the lead and the name, and re-labels the figure", async () => {
    stubApi(() => jsonResponse(200, dayBody(completedClaim(MOTIF))));
    window.localStorage.setItem(
      playRecordKey("nonogram", DATE),
      JSON.stringify(concludedRecord()),
    );
    const NonogramConclusion = await loadConclusion();

    render(<NonogramConclusion date={DATE} />);
    await flush();

    await waitFor(() => {
      expect(caption()).toBeInTheDocument();
    });
    expect(
      screen.getByText(messages.games.nonogram.reveal.lead),
    ).toBeInTheDocument();

    const name = caption();
    expect(name?.tagName).toBe("P");
    expect(name).not.toHaveAttribute("role", "heading");
    expect(
      screen.queryByRole("heading", { name: MOTIF }),
    ).not.toBeInTheDocument();

    expect(
      screen.getByRole("img", {
        name: messages.games.nonogram.reveal.namedAria(MOTIF),
      }),
    ).toBeInTheDocument();

    for (const region of screen.queryAllByRole("status")) {
      expect(region).not.toHaveTextContent(MOTIF);
    }
  });
});

describe("the daily conclusion paints the tones its completed claim carries (T-WEB-S903)", () => {
  it("paints the picture in tones once the claim lands, and only the claimed tones", async () => {
    const tones = motifTones(
      SMALL_PUZZLE.reveal.motifId,
      SMALL_PUZZLE.reveal.mirrored,
    );
    expect(tones).toMatch(/^[.a-z]+$/);
    stubApi(() =>
      jsonResponse(
        200,
        dayBody({ ...completedClaim(MOTIF), motifTones: tones }),
      ),
    );
    window.localStorage.setItem(
      playRecordKey("nonogram", DATE),
      JSON.stringify(concludedRecord()),
    );
    const NonogramConclusion = await loadConclusion();

    render(<NonogramConclusion date={DATE} />);
    await flush();

    const figure = await waitFor(() =>
      screen.getByRole("img", {
        name: messages.games.nonogram.reveal.namedAria(MOTIF),
      }),
    );
    const painted = [
      ...figure.querySelectorAll<SVGPathElement>("[data-toned] path[style]"),
    ].map((path) => path.style.fill);
    expect(painted.sort()).toEqual(
      [...new Set((tones ?? "").replaceAll(".", ""))]
        .map((tone) => `var(--tone-${tone})`)
        .sort(),
    );
  });

  it("stays in ink while the claim carries no tones", async () => {
    stubApi(() => jsonResponse(200, dayBody(completedClaim(MOTIF))));
    window.localStorage.setItem(
      playRecordKey("nonogram", DATE),
      JSON.stringify(concludedRecord()),
    );
    const NonogramConclusion = await loadConclusion();

    render(<NonogramConclusion date={DATE} />);
    await flush();

    await waitFor(() => {
      expect(caption()).toBeInTheDocument();
    });
    expect(document.querySelector("[data-toned]")).toBeNull();
  });
});

describe("the unnamed reveal is the honest degraded case (T-WEB-S324)", () => {
  it("renders exactly today's pre-#64 conclusion when no name is published", async () => {
    stubApi(() => jsonResponse(200, dayBody(completedClaim())));
    window.localStorage.setItem(
      playRecordKey("nonogram", DATE),
      JSON.stringify(concludedRecord()),
    );
    const NonogramConclusion = await loadConclusion();

    render(<NonogramConclusion date={DATE} />);
    await flush();

    expect(
      screen.getByRole("img", { name: messages.games.nonogram.reveal.aria }),
    ).toBeInTheDocument();
    expect(caption()).not.toBeInTheDocument();
    expect(
      screen.queryByText(messages.games.nonogram.reveal.lead),
    ).not.toBeInTheDocument();

    vi.resetModules();
    stubApi(() => jsonResponse(401, { error: "no-session" }));
    const Fresh = await loadConclusion();
    const { unmount } = render(<Fresh date={DATE} />);
    await flush();
    expect(
      screen.getAllByRole("img", {
        name: messages.games.nonogram.reveal.aria,
      }).length,
    ).toBeGreaterThan(0);
    expect(caption()).not.toBeInTheDocument();
    unmount();
  });
});

describe("a name that lands AFTER mount (T-WEB-S325)", () => {
  it("re-labels the already-mounted figure — the named accessible-name residual", async () => {
    let motifName: string | undefined = undefined;
    stubApi(() => jsonResponse(200, dayBody(completedClaim(motifName))));
    window.localStorage.setItem(
      playRecordKey("nonogram", DATE),
      JSON.stringify(concludedRecord()),
    );
    const NonogramConclusion = await loadConclusion();

    render(<NonogramConclusion date={DATE} />);
    await flush();

    expect(
      screen.getByRole("img", { name: messages.games.nonogram.reveal.aria }),
    ).toBeInTheDocument();
    expect(caption()).not.toBeInTheDocument();

    motifName = MOTIF;
    window.dispatchEvent(new Event("focus"));
    await flush();

    await waitFor(() => {
      expect(caption()).toBeInTheDocument();
    });
    expect(
      screen.getByRole("img", {
        name: messages.games.nonogram.reveal.namedAria(MOTIF),
      }),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole("img", {
        name: messages.games.nonogram.reveal.aria,
      }),
    ).not.toBeInTheDocument();
  });
});

describe("the name is composed once, in the wrapper (T-WEB-S326)", () => {
  it("composes AFTER the `fromRecord ?? picture` precedence, and the play screen composes none", async () => {
    stubApi(() => jsonResponse(200, dayBody(completedClaim(MOTIF))));
    const NonogramConclusion = await loadConclusion();

    render(
      <NonogramConclusion
        date={DATE}

        result={{ elapsedMs: 272_000, hintsUsed: 0 }}
        picture={{
          size: SMALL.size,
          cells: SOLUTION.map((mark) => (mark === 1 ? 1 : 0)),
          label: messages.games.nonogram.reveal.aria,
        }}
      />,
    );
    await flush();

    await waitFor(() => {
      expect(caption()).toBeInTheDocument();
    });

    expect(screen.getAllByText(MOTIF)).toHaveLength(1);
    expect(
      screen.getAllByText(messages.games.nonogram.reveal.lead),
    ).toHaveLength(1);

    const source = (path: string) =>
      withoutComments(
        readFileSync(join(import.meta.dirname, "..", path), "utf8"),
      );
    const screenSource = source("src/nonogram/nonogram-screen.tsx");
    expect(screenSource).not.toContain("motifName");
    expect(screenSource).not.toContain("namedAria");

    expect(screenSource).toContain("useServerDayClaim");

    const wrapper = source("src/nonogram/nonogram-conclusion.tsx");
    expect(wrapper.split("dayPicture(")).toHaveLength(2);
    const picture = source(`${PLAY_SRC}/nonogram/day-picture.ts`);
    expect(picture.split("namedAria")).toHaveLength(2);
    expect(picture.split("reveal.lead")).toHaveLength(2);

    const shared = [
      "src/play/conclusion-view.tsx",
      "src/play/conclusion-chrome.tsx",
      "src/play/remote-conclusion-view.tsx",
      `${PLAY_SRC}/play/stamp-face.ts`,
    ]
      .map(source)
      .join("\n");
    expect(shared).not.toContain("messages.games.nonogram");
    expect(shared).toContain("games.termo.outcome");

    expect(shared).toContain("refreshServerDay()");
  });
});

describe("no motif name reaches server markup (T-WEB-S327)", () => {
  it("`/nonogram/concluido` renders none, even with the store already holding one", async () => {
    stubApi(() => jsonResponse(200, dayBody(completedClaim(MOTIF))));
    window.localStorage.setItem(
      playRecordKey("nonogram", DATE),
      JSON.stringify(concludedRecord()),
    );
    const NonogramConclusion = await loadConclusion();

    const { unmount } = render(<NonogramConclusion date={DATE} />);
    await flush();
    await waitFor(() => {
      expect(caption()).toBeInTheDocument();
    });
    unmount();

    const markup = renderToStaticMarkup(<NonogramConclusion date={DATE} />);
    expect(markup.length).toBeGreaterThan(0);
    expect(markup).not.toContain(MOTIF);
    expect(markup).not.toContain(messages.games.nonogram.reveal.lead);

    const page = withoutComments(
      readFileSync(
        join(import.meta.dirname, "..", "app/nonogram/concluido/page.tsx"),
        "utf8",
      ),
    );

    expect(page).toContain("<NonogramConclusion date={daily.date} />");
    expect(page).not.toContain("motifName");
    expect(page).not.toContain("useServerDayClaim");
  });
});

// 3x the 1s interval in subscribeToPlayRecords, which is what these two wait on.
const POLL_WAIT_MS = 3_000;

describe("the payoff-moment refresh (T-WEB-S329)", () => {
  it("a completion that settles `recorded` AFTER mount asks the store for today's truth", async () => {
    const fetchMock = stubApi(() =>
      jsonResponse(200, dayBody(completedClaim(MOTIF))),
    );
    const dayCalls = () =>
      fetchMock.mock.calls.filter((call) => urlOf(call[0]) === `${API_URL}/day`)
        .length;

    const { writePlayRecord } = await import("@miolos/play/play/play-record");
    window.localStorage.setItem(
      playRecordKey("nonogram", DATE),
      JSON.stringify(concludedRecord({ syncOutcome: "pending" })),
    );
    const NonogramConclusion = await loadConclusion();

    const view = render(<NonogramConclusion date={DATE} />);
    await flush();
    const afterMount = dayCalls();

    expect(afterMount).toBeGreaterThanOrEqual(1);

    writePlayRecord(concludedRecord({ syncOutcome: "recorded" }));
    await waitFor(
      () => {
        expect(dayCalls()).toBeGreaterThan(afterMount);
      },
      { timeout: POLL_WAIT_MS },
    );

    const afterNudge = dayCalls();
    view.rerender(<NonogramConclusion date={DATE} />);
    view.rerender(<NonogramConclusion date={DATE} />);
    await flush();
    expect(dayCalls()).toBe(afterNudge);
    view.unmount();
  });

  it("a `rejected` settle asks for nothing", async () => {
    const fetchMock = stubApi(() =>
      jsonResponse(200, dayBody(completedClaim(MOTIF))),
    );
    const dayCalls = () =>
      fetchMock.mock.calls.filter((call) => urlOf(call[0]) === `${API_URL}/day`)
        .length;

    const { writePlayRecord } = await import("@miolos/play/play/play-record");
    window.localStorage.setItem(
      playRecordKey("nonogram", DATE),
      JSON.stringify(concludedRecord({ syncOutcome: "pending" })),
    );
    const NonogramConclusion = await loadConclusion();

    const view = render(<NonogramConclusion date={DATE} />);
    await flush();
    const afterMount = dayCalls();
    expect(afterMount).toBeGreaterThanOrEqual(1);

    expect(screen.queryByText(messages.conclusion.sync.rejected)).toBeNull();

    writePlayRecord(concludedRecord({ syncOutcome: "rejected" }));

    expect(
      await screen.findByText(
        messages.conclusion.sync.rejected,
        {},
        { timeout: POLL_WAIT_MS },
      ),
      "the screen must have SEEN the rejected settle before this asserts on it",
    ).toBeInTheDocument();
    await flush();

    expect(dayCalls()).toBe(afterMount);
    view.unmount();
  });
});

describe("the caption's impeccable worst case (T-WEB-S330)", () => {
  it("no curated motif name can trip `all-caps-body` — measured over the whole shipped library, not over today's motif", () => {
    const sheet = stylesheet("src/play/conclusion-view.module.css");
    const uppercase = (selector: string) =>
      decl(bodyOf(sheet, selector), "text-transform") === "uppercase";

    expect(uppercase(".pictureName")).toBe(true);
    expect(uppercase(".pictureLead")).toBe(true);

    const ALL_CAPS_BODY_MAX = 30;
    expect(messages.games.nonogram.reveal.lead.length).toBeLessThanOrEqual(
      ALL_CAPS_BODY_MAX,
    );
  });
});
