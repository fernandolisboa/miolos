import { GAMES, type DayGameState, type DayResponse } from "@miolos/core";
import { resetDayTruth } from "@miolos/play/day/day-truth";
import { messages } from "@miolos/play/i18n";
import { act, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { ARCHIVED, DATE, SCREENS } from "./day-screens";
import { jsonResponse, urlOf } from "./fetch-stub";

const TOMORROW = "2026-08-02";
const API_URL = "https://api.example.test";
const LINE = "Virou o dia! Este puzzle é de 1 de agosto.";
const PENDING: DayGameState = { status: "pending" };
const DONE: DayGameState = {
  status: "completed",
  elapsedMs: 61_000,
  hintsUsed: 0,
};

let day: string;
let binairo: DayGameState;
let termo: DayGameState;

beforeEach(() => {
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(new Date(`${DATE}T12:00:00Z`));
  window.localStorage.clear();
  resetDayTruth();
  vi.stubEnv("NEXT_PUBLIC_API_URL", API_URL);
  day = DATE;
  binairo = PENDING;
  termo = PENDING;
  vi.stubGlobal(
    "fetch",
    vi.fn((input: RequestInfo | URL) =>
      Promise.resolve(
        urlOf(input) === `${API_URL}/day`
          ? jsonResponse(200, {
              date: day,
              games: {
                ...(Object.fromEntries(
                  GAMES.map((game) => [game, PENDING]),
                ) as DayResponse["games"]),
                binairo,
                termo,
              },
            } satisfies DayResponse)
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

async function returnToTheTab(served: string): Promise<void> {
  day = served;
  await act(async () => {
    window.dispatchEvent(new Event("focus"));
    await new Promise((resolve) => setTimeout(resolve, 0));
  });
}

const SCREEN_OF = Object.fromEntries(SCREENS);

describe("a daily left open past midnight (T-WEB-S2702)", () => {
  it.each(SCREENS)("%s says the day turned", async (route, daily) => {
    render(daily());
    await returnToTheTab(DATE);
    expect(screen.queryByText(LINE)).toBeNull();

    await returnToTheTab(TOMORROW);
    expect(screen.getByText(LINE)).toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: "Abrir o de hoje" }),
    ).toHaveAttribute("href", route);
  });

  it.each(ARCHIVED)("the archived %s never does", async (_game, archived) => {
    render(archived());
    await returnToTheTab(DATE);
    await returnToTheTab(TOMORROW);

    expect(screen.queryByText(LINE)).toBeNull();
  });

  it("stays quiet when the server answers an older day", async () => {
    render(SCREEN_OF["/binairo"]!());
    await returnToTheTab("2026-07-31");

    expect(screen.queryByText(LINE)).toBeNull();
  });
});

describe("the day is the server's (T-WEB-S2705)", () => {
  it("says nothing while only this device's clock has moved on", async () => {
    render(SCREEN_OF["/binairo"]!());
    vi.setSystemTime(new Date("2026-08-03T12:00:00Z"));
    await returnToTheTab(DATE);

    expect(screen.queryByText(LINE)).toBeNull();
  });
});

describe("the game under the notice (T-WEB-S2703)", () => {
  it("keeps its board, its move and its clock", async () => {
    const { container } = render(SCREEN_OF["/binairo"]!());
    await returnToTheTab(DATE);
    const open = [
      ...container.querySelectorAll<HTMLElement>("button[data-cell-index]"),
    ].find((cell) => cell.getAttribute("aria-disabled") !== "true")!;
    fireEvent.click(open);
    const played = open.getAttribute("aria-label");
    expect(played).toMatch(/: [01]/);
    vi.setSystemTime(new Date(`${DATE}T12:01:05Z`));
    await act(async () => {
      await new Promise((resolve) => setTimeout(resolve, 1100));
    });
    expect(screen.getAllByText("01:05")).not.toHaveLength(0);

    await returnToTheTab(TOMORROW);

    expect(screen.getByText(LINE)).toBeInTheDocument();
    expect(open).toBeInTheDocument();
    expect(open).toHaveAttribute("aria-label", played);
    expect(screen.getAllByText("01:05")).not.toHaveLength(0);
  });

  it("stays done when it was finished on another device", async () => {
    binairo = DONE;
    render(SCREEN_OF["/binairo"]!());
    await returnToTheTab(DATE);
    const remote = messages.conclusion.remote.completedNote;
    expect(await screen.findByText(remote)).toBeInTheDocument();

    binairo = PENDING;
    await returnToTheTab(TOMORROW);

    expect(screen.getByText(LINE)).toBeInTheDocument();
    expect(screen.getByText(remote)).toBeInTheDocument();
    const { dayCard, ctaHome } = messages.conclusion;
    expect(
      within(screen.getByRole("complementary")).getByText(dayCard.games.binairo)
        .nextElementSibling,
    ).toHaveTextContent("01:01");
    expect(screen.getByRole("link", { name: ctaHome })).toHaveAttribute(
      "href",
      "/",
    );
  });
});

describe("a screen reader hears the day turn once (T-WEB-S2704)", () => {
  it("fills one live region that was already there, and leaves it alone after", async () => {
    render(SCREEN_OF["/binairo"]!());
    await returnToTheTab(DATE);
    const regions = [...document.querySelectorAll("[aria-live]")];

    await returnToTheTab(TOMORROW);
    const region = screen.getByText(LINE).closest("[aria-live]")!;
    expect(regions).toContain(region);

    const changes = vi.fn();
    const watch = new MutationObserver(changes);
    watch.observe(region, {
      childList: true,
      characterData: true,
      subtree: true,
    });
    termo = DONE;
    await returnToTheTab(TOMORROW);
    watch.disconnect();
    expect(changes).not.toHaveBeenCalled();
  });
});
