import { statsResponseSchema, type StatsCalendarResponse } from "@miolos/core";
import {
  formatElapsed,
  formatLongDate,
  formatMonth,
  messages,
} from "@miolos/play/i18n";
import { medalCopy } from "@miolos/play/medals/copy";
import { dark, light } from "@miolos/ui/tokens";
import { fireEvent, screen, within } from "@testing-library/react-native";
import { processColor } from "react-native";

import { copy } from "../src/copy";
import { TODAY } from "./a-day";
import { held, never, noAnswer, reply, type Route } from "./api";
import { finishedGame, recorded } from "./finished-game";
import { answers, flat, hidden, open, wait } from "./open-screen";

jest.setTimeout(60_000);

const { stats: words } = messages;

const EMPTY = {
  solved: 0,
  bestMs: null,
  averageMs: null,
  averageSampleCount: 0,
  histogram: [0, 0, 0, 0, 0, 0],
};

const STATS = statsResponseSchema.parse({
  date: TODAY,
  binairo: EMPTY,
  sudoku: {
    solved: 7,
    bestMs: 238_000,
    averageMs: 391_000,
    averageSampleCount: 4,
    histogram: [1, 0, 5, 0, 0, 1],
  },
  nonogram: EMPTY,
  crossword: EMPTY,
  queens: EMPTY,
  minesweeper: EMPTY,
  termo: { solved: 12, distribution: [0, 1, 4, 5, 2, 0, 3] },
  perfectDays: 2,
  todayTermoGuesses: null,
});

const CALENDAR: StatsCalendarResponse = {
  days: [
    { date: "2026-11-29", state: "missed", perfect: false },
    { date: "2026-11-30", state: "late", perfect: false },
    { date: "2026-12-01", state: "onTime", perfect: true },
    { date: "2026-12-02", state: "onTime", perfect: false },
    { date: TODAY, state: "missed", perfect: false },
  ],
};

const served: Record<string, Route> = {
  "/stats": answers(STATS),
  "/stats/calendar": answers(CALENDAR),
  "/stats/full-days": answers({ dates: ["2026-12-02"] }),
  "/medals": answers({ medals: [] }),
};

const offline = Object.fromEntries(
  Object.keys(served).map((path) => [path, noAnswer]),
);

let theme: "light" | "dark" = "light";
const openStats = (routes: Record<string, Route> = {}) =>
  open({
    page: () =>
      jest.requireActual<typeof import("../src/stats/stats-screen")>(
        "../src/stats/stats-screen",
      ).StatsScreen,
    routes: { ...served, ...routes },
    theme,
  });

const card = (game: keyof typeof messages.games) =>
  within(screen.getByTestId(`stats-${game}`));

const dayAria = (date: string) => formatLongDate(date);

beforeEach(() => {
  theme = "light";
  jest.useFakeTimers({ now: new Date("2026-12-25T15:00:00Z") });
});

afterEach(() => {
  jest.useRealTimers();
  jest.restoreAllMocks();
});

describe("the statistics screen", () => {
  it.each(Object.keys(served))(
    "T-MOB-S1450 shows only the title and the waiting line until %s answers, then everything at once",
    async (path) => {
      const answered: Record<string, Route> = {
        ...served,
        "/medals": answers({ medals: ["first-win"] }),
      };
      let arrive = () => {};
      const late = new Promise<void>((resolve) => {
        arrive = resolve;
      });
      const { said } = await openStats({
        ...answered,
        [path]: (sent) => late.then(() => (answered[path] ?? never)(sent)),
      });

      expect(
        screen
          .getAllByRole("header")
          .map((title) => title.props.children as string),
      ).toEqual([words.title]);
      expect(screen.getByText(words.loading)).toBeOnTheScreen();
      expect(said()).toContain(words.loading);
      expect(screen.queryByTestId("stats-sudoku", hidden)).toBeNull();

      arrive();
      await wait();

      expect(screen.queryByText(words.loading)).toBeNull();
      expect(
        screen.getByLabelText(words.perfectDays.aria(2)),
      ).toBeOnTheScreen();
      expect(screen.getByText(messages.medals.title)).toBeOnTheScreen();
      expect(screen.getByTestId("stats-sudoku")).toBeOnTheScreen();
      expect(screen.getByText(words.calendar.title)).toBeOnTheScreen();
    },
  );

  it("T-MOB-S1451 shows the counts, each game's rows and bars scaled to its largest", async () => {
    await openStats();

    expect(screen.getByLabelText(words.fullDays.aria(1))).toBeOnTheScreen();
    expect(screen.getByLabelText(words.perfectDays.aria(2))).toBeOnTheScreen();
    expect(card("sudoku").getByText(formatElapsed(238_000))).toBeOnTheScreen();
    expect(card("sudoku").getByText(formatElapsed(391_000))).toBeOnTheScreen();
    expect(card("binairo").getAllByText(words.emptyValue)).toHaveLength(2);

    const bars = card("sudoku").getAllByTestId(/^bucket-bar-/, hidden);
    expect(bars.map((bar) => flat(bar).height)).toEqual(
      [0.2, 0, 1, 0, 0, 0.2].map((share) => share * 64),
    );
    for (const bar of bars) {
      expect(flat(bar).backgroundColor).toBe(light.accentSudoku);
    }
    expect(
      card("sudoku").getByRole("image", {
        name: words.histogram.aria("entre 6 e 8 minutos", 5),
      }),
    ).toBeOnTheScreen();

    const rows = card("termo").getAllByTestId(/^guess-bar-/, hidden);
    expect(rows.map((bar) => flat(bar).width)).toEqual([
      "0%",
      "20%",
      "80%",
      "100%",
      "40%",
      "0%",
      "60%",
    ]);
    for (const bar of rows) {
      expect(flat(bar).backgroundColor).toBe(light.accentTermo);
    }
    expect(
      card("termo").getByRole("image", { name: words.termo.failAria(3) }),
    ).toBeOnTheScreen();
  });

  it("T-MOB-S1452 draws the months newest first, each day with its own label", async () => {
    // Two, so the count's label and the legend's "Dia Cheio" differ.
    await openStats({
      "/stats/full-days": answers({ dates: ["2026-12-01", "2026-12-02"] }),
    });

    expect(
      screen
        .getAllByTestId("month-title")
        .map((title) => title.props.children as string),
    ).toEqual([formatMonth("2026-12-01"), formatMonth("2026-11-01")]);

    const aria = words.calendar.dayAria;
    for (const name of [
      aria.missed(dayAria("2026-11-29")),
      aria.late(dayAria("2026-11-30")),
      aria.onTimeMarked(dayAria("2026-12-01"), messages.dayMark.perfect),
      aria.onTimeMarked(dayAria("2026-12-02"), messages.dayMark.full),
      aria.missed(dayAria(TODAY)),
    ]) {
      expect(screen.getByRole("image", { name })).toBeOnTheScreen();
    }
    for (const word of [
      words.calendar.legend.onTime,
      words.calendar.legend.late,
      words.calendar.legend.missed,
      messages.dayMark.full,
      messages.dayMark.perfect,
    ]) {
      expect(screen.getByText(word)).toBeOnTheScreen();
    }
  });

  it.each(["light", "dark"] as const)(
    "T-MOB-S1453 draws the three states apart, and today's miss without a ring, on a phone with a wrong clock too (%s)",
    async (scheme) => {
      theme = scheme;
      jest.setSystemTime(new Date("2026-11-29T15:00:00Z"));
      const palette = scheme === "light" ? light : dark;
      await openStats();
      const day = (name: string) => flat(screen.getByRole("image", { name }));
      const aria = words.calendar.dayAria;

      expect(
        day(aria.onTimeMarked(dayAria("2026-12-01"), "Dia Perfeito"))
          .backgroundColor,
      ).toBe(palette.accentApp);
      expect(day(aria.late(dayAria("2026-11-30"))).boxShadow).toBe(
        `inset 0 0 0 2px ${palette.accentApp}`,
      );
      expect(day(aria.missed(dayAria("2026-11-29"))).boxShadow).toBe(
        `inset 0 0 0 1px ${palette.line}`,
      );
      expect(day(aria.missed(dayAria(TODAY))).boxShadow).toBeUndefined();
    },
  );

  it.each(["/stats", "/stats/calendar", "/stats/full-days"])(
    "T-MOB-S1454 shows the failure card, never zeros, when %s gives no answer, with the others still on their way",
    async (path) => {
      await openStats({
        ...Object.fromEntries(Object.keys(served).map((all) => [all, never])),
        [path]: () => reply(500, {}),
      });

      expect(
        screen.getByRole("header", { name: copy.serverFault.title }),
      ).toBeOnTheScreen();
      expect(screen.getByText(words.fault)).toBeOnTheScreen();
      expect(screen.queryByText(words.calendar.title)).toBeNull();
      expect(screen.queryByTestId("stats-sudoku")).toBeNull();
    },
  );

  it("T-MOB-S1455 reads everything again on Tentar de novo", async () => {
    const { api } = await openStats({ "/stats": () => reply(500, {}) });
    api.routes["/stats"] = answers(STATS);

    await fireEvent.press(
      screen.getByRole("button", { name: messages.freePlay.error.retry }),
    );
    await wait();

    expect(api.to("/stats/calendar")).toHaveLength(2);
    expect(screen.getByLabelText(words.perfectDays.aria(2))).toBeOnTheScreen();
  });

  it("T-MOB-S1456 says it is offline and reads again when the network is back", async () => {
    const { api } = await openStats(offline);
    expect(
      screen.getByRole("header", { name: copy.offline.title }),
    ).toBeOnTheScreen();
    expect(screen.queryByText(words.fault)).toBeNull();

    Object.assign(api.routes, served);
    await wait(5_000);

    expect(screen.getByLabelText(words.perfectDays.aria(2))).toBeOnTheScreen();
  });

  it("T-MOB-S1456a sends a game finished offline before it reads the numbers again", async () => {
    const { api, app } = await openStats(offline);
    app.writePlayRecord(finishedGame);
    const post = held();
    Object.assign(api.routes, served, { "/completions": post.route });
    const asked = api.to("/stats").length;

    await wait(5_000);
    expect(api.to("/completions")).toHaveLength(1);
    expect(api.to("/stats")).toHaveLength(asked);

    post.resolve(recorded());
    await wait();
    expect(api.to("/stats")).toHaveLength(asked + 1);
  });
});

describe("a player with no result yet", () => {
  const nothing = {
    "/stats": answers({
      ...STATS,
      sudoku: EMPTY,
      termo: { solved: 0, distribution: [0, 0, 0, 0, 0, 0, 0] },
      perfectDays: 0,
    }),
    "/stats/full-days": answers({ dates: [] }),
  };

  it("T-MOB-S1540 gets one empty state in place of the counts and the cards, over the calendar", async () => {
    await openStats(nothing);

    expect(
      screen.getByRole("header", { name: words.empty.title }),
    ).toBeOnTheScreen();
    expect(screen.getByText(words.empty.body)).toBeOnTheScreen();
    expect(screen.queryByTestId("stats-sudoku")).toBeNull();
    expect(screen.queryByLabelText(words.perfectDays.aria(0))).toBeNull();
    expect(
      screen.getByRole("header", { name: words.calendar.title }),
    ).toBeOnTheScreen();
  });

  it("T-MOB-S1541 reads a count of one in the singular", async () => {
    await openStats({ "/stats": answers({ ...STATS, perfectDays: 1 }) });

    for (const [aria, label] of [
      [words.fullDays.aria(1), "Dia Cheio"],
      [words.perfectDays.aria(1), "Dia Perfeito"],
    ] as const) {
      expect(
        within(screen.getByLabelText(aria)).getByText(label, hidden),
      ).toBeOnTheScreen();
    }
  });
});

describe("the medals", () => {
  const earned = {
    "/medals": answers({ medals: ["first-win", "wins-10", "founder"] }),
  };
  const layout = (testID: string, box: object) =>
    fireEvent(screen.getByTestId(testID), "layout", {
      nativeEvent: { layout: box },
    });
  const medal = (id: keyof typeof medalCopy) =>
    screen.getByRole("button", { name: medalCopy[id].name });

  it("T-MOB-S1457 are absent with none earned or no answer", async () => {
    await openStats();
    expect(screen.queryByText(messages.medals.title)).toBeNull();
  });

  it("T-MOB-S1457a stay absent when their read fails, with the rest on screen", async () => {
    await openStats({ "/medals": () => reply(500, {}) });
    expect(screen.queryByText(messages.medals.title)).toBeNull();
    expect(screen.getByTestId("stats-sudoku")).toBeOnTheScreen();
  });

  it("T-MOB-S1458 open one description at a time and close it on a second tap", async () => {
    await openStats(earned);
    await layout("medal-list", { width: 340 });
    for (const id of ["first-win", "founder"]) {
      await layout(`medal-${id}`, { x: 0, y: 0, width: 104, height: 140 });
    }
    const tipOf = (id: keyof typeof medalCopy) =>
      screen.queryByText(medalCopy[id].description, hidden);
    const press = (id: keyof typeof medalCopy) => fireEvent.press(medal(id));

    expect(medal("first-win")).toHaveProp(
      "accessibilityHint",
      medalCopy["first-win"].description,
    );
    expect(tipOf("first-win")).toBeNull();
    await press("first-win");
    expect(tipOf("first-win")).toBeOnTheScreen();
    expect(medal("first-win")).toBeExpanded();
    await press("founder");
    expect(tipOf("first-win")).toBeNull();
    expect(tipOf("founder")).toBeOnTheScreen();
    await press("founder");
    expect(tipOf("founder")).toBeNull();
    expect(medal("founder")).toBeCollapsed();
  });

  it.each([
    ["at the left edge", 0, 0],
    ["in the middle", 240, 124],
    ["at the right edge", 472, 240],
  ])(
    "T-MOB-S1459 put the description under its medal, inside the list (%s)",
    async (_where, x, left) => {
      await openStats(earned);
      // Twice the site's widths: Jest reads at 2x.
      await layout("medal-list", { width: 680 });
      await layout("medal-first-win", {
        x,
        y: 10,
        width: 208,
        height: 140,
      });
      await fireEvent.press(medal("first-win"));

      expect(flat(screen.getByTestId("medal-tip", hidden))).toMatchObject({
        left,
        top: 158,
        width: 440,
      });
    },
  );

  it.each(["light", "dark"] as const)(
    "T-MOB-S1460 are drawn in the theme's colours (%s)",
    async (scheme) => {
      theme = scheme;
      const palette = scheme === "light" ? light : dark;
      await openStats({ "/medals": answers({ medals: ["termo-first-try"] }) });
      const ink = (testID: string) =>
        within(screen.getByTestId("medal-termo-first-try", hidden))
          .getAllByTestId(testID, hidden)
          .map((shape) => shape.props);

      const paint = (hex: string) => ({ type: 0, payload: processColor(hex) });
      expect(ink("ribbon")[0]).toMatchObject({
        fill: paint(palette.accentTermo),
      });
      expect(ink("stripe")[0]).toMatchObject({
        stroke: paint(palette.paperCard),
      });
      expect(ink("disc-shadow")[0]).toMatchObject({
        fill: paint(palette.accentTermo),
        opacity: 0.3,
      });
    },
  );
});
