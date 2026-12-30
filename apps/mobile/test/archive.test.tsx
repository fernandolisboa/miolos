import { GAMES, type Game } from "@miolos/core";
import {
  archiveGameRoute,
  formatLongDate,
  formatTitleDate,
  messages,
  routes,
} from "@miolos/play/i18n";
import { DAY_GAMES } from "@miolos/play/play/day-games";
import { light } from "@miolos/ui/tokens";
import { act, fireEvent, screen } from "@testing-library/react-native";
import { router, useIsFocused, useLocalSearchParams } from "expo-router";
import type { TermoPlayRecord } from "@miolos/play/play/play-record";
import type { ComponentType } from "react";

import { copy } from "../src/copy";
import { NOON_TODAY, YESTERDAY } from "./a-day";
import { held, noAnswer, reply, type Route } from "./api";
import { finishedGame } from "./finished-game";
import type { launch } from "./launch";
import { changeAppState } from "./app-state";
import { answers, flat, hidden, open, wait } from "./open-screen";

jest.mock("expo-router", () => ({
  router: { dismissTo: jest.fn(), push: jest.fn() },
  useIsFocused: jest.fn(() => true),
  useLocalSearchParams: jest.fn(() => ({})),
}));

jest.setTimeout(60_000);

const DATES = [YESTERDAY, "2026-12-23", "2026-11-15", "2025-11-20"];
const published = (dates: readonly string[]) => answers({ dates });
const dayOf = (date: string, games: readonly Game[] = GAMES) =>
  answers({
    date,
    games: Object.fromEntries(GAMES.map((g) => [g, games.includes(g)])),
  });
const DAY_PATH = `/archive/day?date=${YESTERDAY}`;
const gone = () => reply(404, { error: "no-puzzle" });

const openCalendar = (
  answer: Route = published(DATES),
  before?: (app: ReturnType<typeof launch>) => void,
) =>
  open({
    page: () =>
      jest.requireActual<{ default: ComponentType }>("../src/app/arquivo/index")
        .default,
    routes: { "/archive": answer },
    before,
  });

const openDay = (
  answer: Route = dayOf(YESTERDAY),
  before?: (app: ReturnType<typeof launch>) => void,
  date: string = YESTERDAY,
) => {
  jest.mocked(useLocalSearchParams).mockReturnValue({ data: date });
  return open({
    page: () =>
      jest.requireActual<{ default: ComponentType }>(
        "../src/app/arquivo/[data]/index",
      ).default,
    routes: { [`/archive/day?date=${date}`]: answer },
    before,
  });
};

const press = (name: string | RegExp) =>
  fireEvent.press(screen.getByRole("button", { name }));
const title = () => screen.getByTestId("calendar-title");
const linkedDays = () =>
  screen
    .queryAllByTestId(/^day-/, hidden)
    .map(({ props }) => (props.testID as string).slice(4));
const periods = () =>
  screen
    .queryAllByTestId(/^period-/)
    .map(({ props }) => (props.testID as string).slice(7));

async function focusAgain(redraw: () => Promise<void>) {
  jest.mocked(useIsFocused).mockReturnValue(false);
  await redraw();
  jest.mocked(useIsFocused).mockReturnValue(true);
  await redraw();
  await wait();
}

beforeEach(() => {
  jest.useFakeTimers({ now: NOON_TODAY });
  jest.clearAllMocks();
  jest.mocked(useIsFocused).mockReturnValue(true);
});

afterEach(() => {
  jest.useRealTimers();
});

describe("the calendar", () => {
  it("T-MOB-S1380 opens on the newest month, links the published days alone and asks with no account", async () => {
    const { api } = await openCalendar();

    expect(
      screen.getByRole("header", { name: messages.archive.title }),
    ).toBeOnTheScreen();
    expect(screen.getByText(messages.archive.lead)).toBeOnTheScreen();
    expect(title()).toHaveTextContent("dezembro de 2026");
    expect(linkedDays()).toEqual(["2026-12-23", YESTERDAY]);
    const day = screen.getByRole("link", {
      name: `${formatLongDate(YESTERDAY)} — quinta-feira`,
    });
    expect(flat(day)).toMatchObject({ borderWidth: 1, aspectRatio: 1 });
    expect(flat(screen.getByText("25", hidden))).toMatchObject({
      color: light.ink2,
      fontVariant: ["tabular-nums"],
    });
    await fireEvent.press(day);
    expect(router.push).toHaveBeenLastCalledWith(`/arquivo/${YESTERDAY}`);

    await fireEvent.press(
      screen.getByRole("link", { name: messages.play.backAria }),
    );
    expect(router.dismissTo).toHaveBeenLastCalledWith(routes.home);
    expect(api.sent.map(({ path }) => path)).toEqual(["/archive"]);
    expect(api.sent[0]!.headers?.Authorization).toBeUndefined();
  });

  it("T-MOB-S1381 steps over the months that have puzzles, and stops at the ends", async () => {
    await openCalendar();

    expect(screen.queryByRole("button", { name: /^Próximo mês/ })).toBeNull();
    await press("Mês anterior · novembro de 2026");
    expect(title()).toHaveTextContent("novembro de 2026");
    expect(linkedDays()).toEqual(["2026-11-15"]);
    await press("Mês anterior · novembro de 2025");
    expect(screen.queryByRole("button", { name: /^Mês anterior/ })).toBeNull();
    await press("Próximo mês · novembro de 2026");
    expect(title()).toHaveTextContent("novembro de 2026");
  });

  it("T-MOB-S1382 drills into months and years, where only published periods can be tapped", async () => {
    await openCalendar();

    expect(title().props.accessibilityHint).toBe("Escolher outro mês");
    await fireEvent.press(title());
    expect(title()).toHaveTextContent("2026");
    expect(periods()).toEqual(["2026-11", "2026-12"]);
    expect(screen.queryByTestId(`day-${YESTERDAY}`)).toBeNull();
    expect(screen.getByTestId(`day-${YESTERDAY}`, hidden)).toBeTruthy();
    expect(
      screen.getByRole("button", { name: "dezembro de 2026" }),
    ).toBeSelected();
    expect(
      flat(screen.getByRole("button", { name: "dezembro de 2026" })),
    ).toMatchObject({ backgroundColor: light.ink });
    expect(screen.getByText("jan", hidden)).toBeTruthy();
    expect(
      screen.queryByRole("button", { name: "janeiro de 2026" }),
    ).toBeNull();

    await press("dezembro de 2026");
    expect(title()).toHaveTextContent("dezembro de 2026");
    expect(linkedDays()).toEqual(["2026-12-23", YESTERDAY]);

    await fireEvent.press(title());
    await press("Ano anterior · 2025");
    expect(periods()).toEqual(["2025-11"]);
    await press("Próximo ano · 2026");
    expect(title().props.accessibilityHint).toBe("Escolher outro ano");
    await fireEvent.press(title());
    expect(screen.getByText("2025–2026")).toBeOnTheScreen();
    expect(periods()).toEqual(["2025", "2026"]);
    await press("2025");
    await press("novembro de 2025");
    expect(title()).toHaveTextContent("novembro de 2025");
    expect(linkedDays()).toEqual(["2025-11-20"]);
  });

  it("T-MOB-S1383 rereads on focus, keeps the month, and leaves it when it has no puzzle left", async () => {
    const { api, redraw } = await openCalendar();
    await press("Mês anterior · novembro de 2026");

    await focusAgain(redraw);
    expect(api.to("/archive")).toHaveLength(2);
    expect(title()).toHaveTextContent("novembro de 2026");

    api.routes["/archive"] = published([YESTERDAY, "2025-11-20"]);
    await focusAgain(redraw);
    expect(title()).toHaveTextContent("dezembro de 2026");
    expect(linkedDays()).toEqual([YESTERDAY]);
  });

  it("T-MOB-S1384 says why it could not read, tries again, and on the network's return", async () => {
    let online = () => {};
    const { api, said } = await openCalendar(noAnswer, (app) => {
      const listen = app.lifecycle.listen.bind(app.lifecycle);
      jest.spyOn(app.lifecycle, "listen").mockImplementation((event, run) => {
        if (event === "online") {
          online = run;
        }
        return listen(event, run);
      });
    });
    expect(screen.getByTestId("message-card")).toBeOnTheScreen();
    expect(said()).toContain(copy.archive.loading);

    await press(messages.freePlay.error.retry);
    await wait();
    expect(api.to("/archive")).toHaveLength(2);

    api.routes["/archive"] = published(DATES);
    await act(() => {
      online();
    });
    await wait();
    expect(title()).toHaveTextContent("dezembro de 2026");
  });

  it("T-MOB-S1385 keeps what it shows while rereading and when the reread fails", async () => {
    const { api, redraw } = await openCalendar();
    api.routes["/archive"] = noAnswer;
    await focusAgain(redraw);
    expect(title()).toHaveTextContent("dezembro de 2026");
    expect(screen.queryByTestId("message-card")).toBeNull();
  });

  it("T-MOB-S1386 ignores the late answer of an older read", async () => {
    const first = held();
    const { api, redraw } = await openCalendar(first.route);
    expect(screen.getByTestId("calendar-pending", hidden)).toBeTruthy();
    api.routes["/archive"] = published([YESTERDAY]);
    await focusAgain(redraw);
    await act(() => {
      first.resolve(reply(200, { dates: ["2025-11-20"] }));
    });
    await wait();
    expect(linkedDays()).toEqual([YESTERDAY]);
  });

  it("T-MOB-S1351 rereads when the app comes back to the front", async () => {
    const { api } = await openCalendar();
    api.routes["/archive"] = published([YESTERDAY]);
    await act(() => {
      changeAppState("background");
      changeAppState("active");
    });
    await wait();
    expect(linkedDays()).toEqual([YESTERDAY]);
  });

  it("T-MOB-S1387 says when the archive has nothing yet", async () => {
    await openCalendar(published([]));
    expect(screen.getByText(messages.archive.empty)).toBeOnTheScreen();
    expect(screen.queryByTestId("calendar-title")).toBeNull();
  });
});

const termoLost: TermoPlayRecord = {
  v: 1,
  game: "termo",
  date: YESTERDAY,
  guesses: Array.from({ length: 6 }, () => ({
    guess: "termo",
    tiles: ["absent", "absent", "absent", "absent", "absent"],
  })),
  answer: "termo",
  outcome: "lost",
  elapsedMs: 1_000,
  hintsUsed: 0,
  concluded: true,
  pendingSync: false,
  syncOutcome: "recorded",
};

const cardNames = () =>
  screen
    .queryAllByTestId(/^archive-card-/)
    .map(({ props }) => (props.testID as string).slice(13));

describe("an archived day", () => {
  it("T-MOB-S1388 deals one card per published game, in Hoje's order, each to its puzzle", async () => {
    const games = DAY_GAMES.filter((game) => game !== "sudoku");
    const { api } = await openDay(dayOf(YESTERDAY, games));

    expect(
      screen.getByRole("header", { name: formatTitleDate(YESTERDAY) }),
    ).toBeOnTheScreen();
    expect(cardNames()).toEqual(games);
    for (const game of games) {
      await fireEvent.press(
        screen.getByRole("link", {
          name: `Jogar ${messages.games[game].name} de ${formatLongDate(YESTERDAY)}`,
        }),
      );
      expect(router.push).toHaveBeenLastCalledWith(
        archiveGameRoute(YESTERDAY, game),
      );
    }
    expect(flat(screen.getByTestId("archive-card-termo")).transform).toEqual([
      { rotate: "-0.8deg" },
    ]);
    expect(
      flat(screen.getByTestId("archive-card-crossword")).transform,
    ).toEqual([{ rotate: "0.6deg" }]);
    expect(screen.queryByTestId("done-chip", hidden)).toBeNull();
    await fireEvent.press(
      screen.getByRole("link", { name: "Voltar para dezembro de 2026" }),
    );
    expect(router.dismissTo).toHaveBeenLastCalledWith(routes.archive);
    expect(api.sent.map(({ path }) => path)).toEqual([DAY_PATH]);
    expect(api.sent[0]!.headers?.Authorization).toBeUndefined();
  });

  it("T-MOB-S1389 stamps what this device finished, without making the card taller", async () => {
    await openDay(dayOf(YESTERDAY), (app) => {
      app.writePlayRecord({ ...finishedGame, date: YESTERDAY });
      app.writePlayRecord(termoLost);
    });
    const longDate = formatLongDate(YESTERDAY);
    const done = screen.getByRole("link", {
      name: `Ver o resultado do Binairo de ${longDate}`,
    });
    const played = screen.getByRole("link", {
      name: `Ver o resultado do Termo de ${longDate} — jogado`,
    });
    expect(done).toHaveTextContent(/Feito/);
    expect(played).toHaveTextContent(/Jogado/);
    expect(screen.getAllByTestId("done-chip", hidden)).toHaveLength(2);
    for (const chip of screen.getAllByTestId("done-chip", hidden)) {
      expect(flat(chip.parent!)).toEqual({ marginVertical: -5.5 });
    }
  });

  it("T-MOB-S1390 a day killed while the screen was away is gone at the next look", async () => {
    const { api, redraw } = await openDay();
    api.routes[DAY_PATH] = gone;
    await focusAgain(redraw);

    expect(cardNames()).toEqual([]);
    expect(screen.getByText(copy.archive.missing.title)).toBeOnTheScreen();
    expect(screen.getByText(copy.archive.missing.body)).toBeOnTheScreen();
    expect(screen.queryByText(messages.freePlay.error.retry)).toBeNull();
    await fireEvent.press(
      screen.getByRole("link", { name: messages.archive.backToIndexAria }),
    );
    expect(router.dismissTo).toHaveBeenLastCalledWith(routes.archive);
  });

  it("T-MOB-S1391 a date the address made up is missing, with no title and no retry", async () => {
    await openDay(
      () => reply(400, { error: "invalid-date" }),
      undefined,
      "ontem",
    );
    expect(screen.getByText(copy.archive.missing.title)).toBeOnTheScreen();
    expect(screen.queryByText(messages.freePlay.error.retry)).toBeNull();
    expect(screen.getAllByRole("link")).toHaveLength(2);
  });

  it("T-MOB-S1392 a failed read offers to try again", async () => {
    const { api } = await openDay(() => reply(500, {}));
    expect(screen.getByText(copy.archive.serverFault)).toBeOnTheScreen();
    api.routes[DAY_PATH] = dayOf(YESTERDAY);
    await press(messages.freePlay.error.retry);
    await wait();
    expect(cardNames()).toEqual(DAY_GAMES);
  });

  it("T-MOB-S1352 shows the other day when the address changes in place", async () => {
    const other = "2026-11-15";
    const { api, redraw } = await openDay();
    const answer = held();
    api.routes[`/archive/day?date=${other}`] = answer.route;
    jest.mocked(useLocalSearchParams).mockReturnValue({ data: other });
    await redraw();
    await wait();
    expect(cardNames()).toEqual([]);

    await act(() => {
      answer.resolve(
        reply(200, {
          date: other,
          games: Object.fromEntries(GAMES.map((g) => [g, g === "termo"])),
        }),
      );
    });
    await wait();
    expect(
      screen.getByRole("header", { name: formatLongDate(other) }),
    ).toBeOnTheScreen();
    expect(cardNames()).toEqual(["termo"]);
  });
});
