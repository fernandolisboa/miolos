import { GAMES, type DayResponse } from "@miolos/core";
import { formatLongDate, messages } from "@miolos/play/i18n";
import { resetDayTruth } from "@miolos/play/day/day-truth";
import { DAY_GAMES } from "@miolos/play/play/day-games";
import { writePlayRecord } from "@miolos/play/play/play-record";
import { act, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import HojePage from "../app/page";
import { jsonResponse, urlOf } from "./fetch-stub";
import { shownCards } from "./hub-tile";

const router = vi.hoisted(() => ({ refresh: vi.fn() }));
vi.mock("next/navigation", () => ({ useRouter: () => router }));

const YESTERDAY = "2026-07-30";
const DATE = "2026-07-31";
const TOMORROW = "2026-08-01";
const API_URL = "https://api.example.test";

const PENDING: DayResponse["games"]["binairo"] = { status: "pending" };

const dayOf = (date: string): DayResponse => ({
  date,
  games: {
    ...(Object.fromEntries(
      GAMES.map((game) => [game, PENDING]),
    ) as DayResponse["games"]),
    binairo,
  },
});

let day: string;
let binairo = PENDING;
let streak: () => Response | Promise<Response>;

beforeEach(() => {
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(new Date(`${DATE}T12:00:00Z`));
  window.localStorage.clear();
  resetDayTruth();
  router.refresh.mockReset();
  vi.stubEnv("NEXT_PUBLIC_API_URL", API_URL);
  day = DATE;
  binairo = PENDING;
  streak = () =>
    jsonResponse(200, { date: DATE, streak: 3, todayCounts: true });
  vi.stubGlobal(
    "fetch",
    vi.fn((input: RequestInfo | URL) => {
      const url = urlOf(input);
      if (url === `${API_URL}/day`) {
        return Promise.resolve(jsonResponse(200, dayOf(day)));
      }
      return url === `${API_URL}/streak`
        ? Promise.resolve(streak())
        : Promise.resolve(jsonResponse(401, { error: "no-session" }));
    }),
  );
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
  vi.useRealTimers();
});

async function returnToTheTab(served: string, claim = PENDING): Promise<void> {
  day = served;
  binairo = claim;
  await act(async () => {
    window.dispatchEvent(new Event("focus"));
    await new Promise((resolve) => setTimeout(resolve, 0));
  });
}

describe("the hub after midnight (T-WEB-S2402)", () => {
  it("refreshes the page's server data once when /day answers a later date", async () => {
    render(<HojePage />);
    await returnToTheTab(DATE);
    expect(router.refresh).not.toHaveBeenCalled();

    await returnToTheTab(TOMORROW);
    expect(router.refresh).toHaveBeenCalledTimes(1);

    await returnToTheTab(TOMORROW, {
      status: "completed",
      elapsedMs: 1000,
      hintsUsed: 0,
    });
    expect(router.refresh).toHaveBeenCalledTimes(1);
  });

  it("leaves the page alone when /day answers an older date", async () => {
    render(<HojePage />);
    await returnToTheTab(DATE);
    await returnToTheTab(YESTERDAY);

    expect(router.refresh).not.toHaveBeenCalled();
  });
});

describe("the new day on the refreshed hub (T-WEB-S2403)", () => {
  it("shows its date, count, cards and streak once the server page renders again", async () => {
    writePlayRecord({
      v: 1,
      game: "binairo",
      date: DATE,
      entries: Array.from({ length: 64 }, () => null),
      elapsedMs: 407_000,
      hintsUsed: 0,
      concluded: true,
      pendingSync: false,
      syncOutcome: "recorded",
    });
    const { rerender } = render(<HojePage />);
    await screen.findByRole("img", { name: messages.hoje.streak.aria(3) });
    expect(shownCards()).toHaveLength(DAY_GAMES.length - 1);
    expect(
      screen.getByText(messages.hoje.completedOfTotal(1, DAY_GAMES.length)),
    ).toBeInTheDocument();

    let answer: (response: Response) => void = () => undefined;
    streak = () =>
      new Promise<Response>((resolve) => {
        answer = resolve;
      });
    vi.setSystemTime(new Date(`${TOMORROW}T12:00:00Z`));
    router.refresh.mockImplementation(() => {
      rerender(<HojePage />);
    });
    await returnToTheTab(TOMORROW);

    expect(screen.getByText(formatLongDate(TOMORROW))).toBeInTheDocument();
    expect(
      screen.getByText(messages.hoje.completedOfTotal(0, DAY_GAMES.length)),
    ).toBeInTheDocument();
    expect(shownCards()).toHaveLength(DAY_GAMES.length);
    expect(screen.queryByRole("img", { name: /sequência/ })).toBeNull();

    await act(async () => {
      answer(
        jsonResponse(200, { date: TOMORROW, streak: 4, todayCounts: false }),
      );
      await Promise.resolve();
    });
    await waitFor(() => {
      expect(
        screen.getByRole("img", { name: messages.hoje.streak.aria(4) }),
      ).toBeInTheDocument();
    });
  });
});
