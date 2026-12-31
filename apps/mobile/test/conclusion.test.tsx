import {
  recordFor,
  TIMED_GAMES,
  timeBucketIndex,
  type DailyBinairoResponse,
  type DayGameState,
  type StatsResponse,
} from "@miolos/core";
import { evaluateGuess } from "@miolos/games/termo";
import { generateBinairo } from "@miolos/games/binairo";
import { messages } from "@miolos/play/i18n";
import { DAY_GAMES } from "@miolos/play/play/day-games";
import { termoOutcome } from "@miolos/play/play/termo-outcome";
import type {
  BinairoPlayRecord,
  TermoPlayRecord,
} from "@miolos/play/play/play-record";
import { dark, light } from "@miolos/ui/tokens";
import { fireEvent, screen, within } from "@testing-library/react-native";
import { router } from "expo-router";
import type { ComponentProps, ReactElement } from "react";
import type * as ReactNative from "react-native";
import type * as Reanimated from "react-native-reanimated";

import { copy } from "../src/copy";
import { accentTint, alpha } from "../src/theme";
import { aDay, NOON_TODAY, TODAY, YESTERDAY } from "./a-day";
import { statsOf } from "./a-stats";
import { never, noAnswer, reply, type Route } from "./api";
import { measure, openDaily, record, write } from "./open-daily";
import { answers, flat, hidden, open, wait } from "./open-screen";

jest.setTimeout(60_000);

const { conclusion, games, share } = messages;

type Views = typeof import("../src/conclusion/conclusion");
type Local = ComponentProps<Views["LocalConclusion"]>;
type Options = Partial<Parameters<typeof open>[0]>;

const streakOf = (streak: number) =>
  answers({ date: TODAY, streak, todayCounts: true });

const mount = (
  view: (views: Views) => ReactElement,
  routes: Record<string, Route> = {},
  options: Options = {},
) =>
  open({
    ...options,
    page: () => {
      const views = jest.requireActual<Views>("../src/conclusion/conclusion");
      return () => view(views);
    },
    routes: {
      "/day": answers(aDay(TODAY)),
      "/streak": streakOf(3),
      ...routes,
    },
  });

const local = (
  props: Partial<Local> = {},
  routes?: Record<string, Route>,
  options?: Options,
) =>
  mount(
    ({ LocalConclusion }) => (
      <LocalConclusion
        game="binairo"
        date={TODAY}
        result={{ elapsedMs: 252_000, hintsUsed: 1 }}
        outcome={undefined}
        answer={undefined}
        fresh={false}
        {...props}
      />
    ),
    routes,
    options,
  );

const remote = (
  game: Local["game"],
  claim: DayGameState,
  routes: Record<string, Route> = {},
  options?: Options,
) =>
  mount(
    ({ RemoteConclusion }) => (
      <RemoteConclusion game={game} date={TODAY} claim={claim} />
    ),
    { "/day": answers(aDay(TODAY, { [game]: claim })), ...routes },
    options,
  );

const finished = (
  over: Partial<BinairoPlayRecord> = {},
): BinairoPlayRecord => ({
  v: 1,
  game: "binairo",
  date: TODAY,
  entries: Array.from({ length: 64 }, () => null),
  grid: Array.from({ length: 64 }, (_, i) => (i % 2 === 0 ? 0 : 1)),
  elapsedMs: 252_000,
  hintsUsed: 1,
  concluded: true,
  pendingSync: false,
  syncOutcome: "recorded",
  ...over,
});

const keeping = (kept: BinairoPlayRecord | TermoPlayRecord): Options => ({
  before: (app) => void app.writePlayRecord(kept),
});

const statsWith = (
  binairo: Partial<StatsResponse["binairo"]> = {},
): StatsResponse => {
  const histogram: StatsResponse["binairo"]["histogram"] = [0, 0, 0, 0, 0, 0];
  histogram[timeBucketIndex("binairo", 252_000)] = 2;
  return {
    ...statsOf(3),
    ...recordFor(TIMED_GAMES, () => ({
      solved: 4,
      bestMs: 61_000,
      averageMs: 300_000,
      averageSampleCount: 4,
      histogram,
      ...binairo,
    })),
  };
};

const shareButton = () => screen.queryByRole("button", { name: share.label });
// The screen holds the React Native of its own launch, so this comes after it.
const sharing = () =>
  jest.spyOn(
    jest.requireActual<typeof ReactNative>("react-native").Share,
    "share",
  );
const motion = (reduced: boolean) => {
  jest.requireMock<typeof Reanimated>(
    "react-native-reanimated",
  ).useReducedMotion = jest.fn(() => reduced);
};

beforeEach(() => {
  jest.useFakeTimers({ now: NOON_TODAY });
  jest.clearAllMocks();
});

afterEach(() => {
  jest.useRealTimers();
});

describe("sharing", () => {
  it("T-MOB-S1260 hands the system sheet one string, the site's", async () => {
    await local({}, {}, keeping(finished()));
    const sheet = sharing().mockResolvedValue({
      action: "sharedAction",
      activityType: undefined,
    });
    await fireEvent.press(shareButton()!);
    expect(sheet.mock.calls).toEqual([
      [
        {
          message:
            "Miolos · Binairo · 25 dez\n04:12\n\nhttps://miolos.app/arquivo/2026-12-25/binairo",
        },
      ],
    ]);
  });

  it("T-MOB-S1261 draws a Termo's tiles and no word", async () => {
    await local(
      { game: "termo", outcome: undefined },
      {},
      keeping({
        v: 1,
        game: "termo",
        date: TODAY,
        guesses: [
          { guess: "termo", tiles: [...evaluateGuess("termo", "termo")] },
        ],
        answer: "termo",
        outcome: "won",
        elapsedMs: 61_000,
        hintsUsed: 0,
        concluded: true,
        pendingSync: false,
        syncOutcome: "recorded",
      }),
    );
    const sheet = sharing().mockResolvedValue({
      action: "sharedAction",
      activityType: undefined,
    });
    await fireEvent.press(shareButton()!);
    expect(sheet.mock.calls[0]![0]).toEqual({
      message:
        "Miolos · Termo · 25 dez\n1/6\n\n🟩🟩🟩🟩🟩\n\nhttps://miolos.app/arquivo/2026-12-25/termo",
    });
  });

  it("T-MOB-S1262 shares a lost game as played, with no time", async () => {
    await local(
      { game: "minesweeper", outcome: games.minesweeper.conclusion.played },
      {},
      {
        before: (app) =>
          void app.writePlayRecord({
            v: 1,
            game: "minesweeper",
            date: TODAY,
            entries: Array.from({ length: 160 }, () => 0),
            hit: 5,
            elapsedMs: 9_000,
            hintsUsed: 0,
            concluded: true,
            pendingSync: false,
            syncOutcome: "recorded",
          }),
      },
    );
    const sheet = sharing().mockResolvedValue({
      action: "sharedAction",
      activityType: undefined,
    });
    await fireEvent.press(shareButton()!);
    expect(sheet.mock.calls[0]![0]).toEqual({
      message:
        "Miolos · Campo Minado · 25 dez\n💥 Jogado\n\nhttps://miolos.app/arquivo/2026-12-25/campo-minado",
    });
  });

  it("T-MOB-S1263 says nothing when the sheet is closed", async () => {
    const { said } = await local();
    sharing().mockResolvedValue({
      action: "dismissedAction",
      activityType: undefined,
    });
    await fireEvent.press(shareButton()!);
    await wait();
    expect(screen.queryByText(copy.share.failed)).toBeNull();
    expect(said()).toEqual([]);
    expect(shareButton()).toBeEnabled();
  });

  it("T-MOB-S1264 says a sheet that would not open, for a while, and again", async () => {
    const { said } = await local();
    const sheet = sharing().mockImplementation(
      () =>
        new Promise((_, refuse) => {
          setTimeout(refuse, 10);
        }),
    );
    const press = async () => {
      await fireEvent.press(shareButton()!);
      await wait(10);
    };
    await press();
    expect(flat(screen.getByText(copy.share.failed)).minHeight).toBe(21);
    expect(said()).toEqual([copy.share.failed]);
    await wait(5_000);
    expect(screen.queryByText(copy.share.failed)).toBeNull();

    await press();
    await press();
    expect(said()).toHaveLength(3);
    sheet.mockReturnValue(new Promise(() => {}));
    await press();
    expect(screen.queryByText(copy.share.failed)).toBeNull();
    expect(shareButton()).toBeEnabled();
  });
});

describe("a game that ended here", () => {
  it.each(DAY_GAMES.filter((game) => game !== "termo"))(
    "T-MOB-S1265 %s shows its title, its stamp, its own chip and a share button",
    async (game) => {
      const { said } = await local({ game, fresh: true });
      const { title, kicker } = games[game].conclusion;
      const words = conclusion.stampAria(title, "04:12", 1);
      expect(screen.getByRole("header", { name: title })).toBeOnTheScreen();
      expect(screen.getByText(kicker)).toBeOnTheScreen();
      expect(screen.getByLabelText(words)).toBeOnTheScreen();
      expect(said()).toEqual([words]);
      expect(
        within(screen.getByTestId(`chip-${game}`)).getByText("04:12"),
      ).toBeOnTheScreen();
      expect(shareButton()).toBeOnTheScreen();
      await fireEvent.press(
        screen.getByRole("link", { name: conclusion.backAria }),
      );
      expect(router.dismissTo).toHaveBeenLastCalledWith("/");
    },
  );

  it.each([
    ["light", light],
    ["dark", dark],
  ] as const)(
    "T-MOB-S1266 rings a win in the accent and a loss in grey (%s)",
    async (theme, palette) => {
      const won = await local({}, {}, { theme });
      const stamp = () => flat(screen.getByTestId("round-stamp"));
      expect(stamp()).toMatchObject({
        width: 2 * 108,
        height: 2 * 108,
        borderWidth: 3,
        borderColor: palette.accentBinairo,
      });
      const inside = within(screen.getByTestId("round-stamp"));
      expect(flat(inside.getByText("04:12")).fontSize).toBe(28);
      await won.close();

      await local(
        {
          game: "minesweeper",
          outcome: games.minesweeper.conclusion.played,
        },
        {},
        { theme },
      );
      expect(stamp()).toMatchObject({
        borderWidth: 1.5,
        borderColor: palette.ink2,
        transform: [{ rotate: "0deg" }],
      });
      expect(stamp()).not.toHaveProperty("animationName");
    },
  );

  it.each([false, true])(
    "T-MOB-S1267 a win reopened settles unless motion is reduced (%s), with no press",
    async (reduced) => {
      await local({}, {}, { before: () => motion(reduced) });
      const stamp = flat(screen.getByTestId("round-stamp"));
      expect(stamp.transform).toEqual([{ rotate: "-6deg" }]);
      expect("animationName" in stamp).toBe(!reduced);
      expect(screen.queryByTestId(/^stamp-flourish/, hidden)).toBeNull();
    },
  );

  it.each([
    ["won", {}],
    [
      "lost",
      {
        game: "minesweeper",
        outcome: games.minesweeper.conclusion.played,
      },
    ],
  ] as const)(
    "T-MOB-S1268 a game that just ended is %s with a flourish",
    async (outcome, props) => {
      await local({ ...props, fresh: true });
      expect(
        screen.getByTestId(`stamp-flourish-${outcome}`, hidden),
      ).toBeOnTheScreen();
    },
  );

  it.each([
    ["light", light],
    ["dark", dark],
  ] as const)(
    "T-MOB-S1269 the chips say done, played and missing apart (%s)",
    async (theme, palette) => {
      await local(
        {},
        {
          "/day": answers(
            aDay(TODAY, {
              sudoku: { status: "completed", elapsedMs: 61_000 },
              termo: { status: "completed" },
              minesweeper: { status: "played" },
            }),
          ),
        },
        { theme },
      );
      const chip = (game: string) => screen.getByTestId(`chip-${game}`);
      const values = { sudoku: "01:01", termo: "feito", queens: "falta" };
      for (const [game, value] of Object.entries(values)) {
        expect(within(chip(game)).getByText(value)).toBeOnTheScreen();
      }
      expect(within(chip("minesweeper")).getByText("jogado")).toBeOnTheScreen();
      expect(within(chip("nonogram")).getByText("Nonogram")).toBeOnTheScreen();
      expect(flat(chip("sudoku"))).toMatchObject({
        backgroundColor: accentTint(palette, "binairo", 0.1),
      });
      expect(flat(chip("sudoku"))).toMatchObject({
        borderWidth: 1.5,
        borderColor: "transparent",
      });
      expect(flat(chip("minesweeper"))).toMatchObject({
        borderStyle: "solid",
        borderColor: palette.line,
      });
      expect(flat(chip("queens"))).toMatchObject({
        borderStyle: "dashed",
        flexGrow: 1,
        flexShrink: 1,
        flexBasis: "auto",
      });
    },
  );

  it("T-MOB-S1720 a Termo won here shows its count, with nothing asked", async () => {
    await local({ game: "termo", outcome: termoOutcome(1) });
    expect(screen.getByTestId("chip-termo")).toHaveTextContent("Termo1/6");
  });

  it.each([
    [
      "another game's ending",
      () =>
        local(
          {},
          {
            "/day": answers(aDay(TODAY, { termo: { status: "completed" } })),
            "/stats": answers(statsOf(3)),
          },
          keeping(finished()),
        ),
    ],
    [
      "its own",
      () =>
        remote(
          "termo",
          { status: "completed" },
          { "/stats": answers(statsOf(3)) },
        ),
    ],
  ])(
    "T-MOB-S1721 a Termo won elsewhere shows the server's count on %s",
    async (_, show) => {
      await show();
      expect(screen.getByTestId("chip-termo")).toHaveTextContent("Termo3/6");
    },
  );

  it("T-MOB-S1722 lays the chips in rows of 2, 3 and 2", async () => {
    await local();
    const rows = screen.getAllByTestId("chip-row");
    expect(
      rows.map((row) => within(row).getAllByTestId(/^chip-(?!row)/).length),
    ).toEqual([2, 3, 2]);
    for (const row of rows) {
      expect(flat(row).flexDirection).toBe("row");
      expect(flat(row).flexWrap).toBe("wrap");
    }
  });

  it("T-MOB-S1270 leads to the next pending daily, in its accent", async () => {
    await local();
    const next = screen.getByRole("button", {
      name: conclusion.ctaNext(games.termo.name),
    });
    expect(flat(within(next).getByTestId("raised-face")).backgroundColor).toBe(
      light.accentTermo,
    );
    await fireEvent.press(next);
    expect(router.replace).toHaveBeenLastCalledWith("/termo");
  });

  it.each([
    [
      "with nothing pending",
      TODAY,
      recordFor(DAY_GAMES, () => ({ status: "completed" as const })),
    ],
    ["of a past day", YESTERDAY, {}],
  ])("T-MOB-S1271 %s leads home", async (_, date, done) => {
    await local({ date }, { "/day": answers(aDay(TODAY, done)) });
    await fireEvent.press(
      screen.getByRole("button", { name: conclusion.ctaHome }),
    );
    expect(router.dismissTo).toHaveBeenLastCalledWith("/");
    expect(router.replace).not.toHaveBeenCalled();
  });

  it("T-MOB-S1518 opens the statistics, for a game that ended here or elsewhere", async () => {
    const press = () =>
      fireEvent.press(screen.getByRole("link", { name: conclusion.stats }));

    await local();
    await press();
    expect(router.push).toHaveBeenLastCalledWith("/estatisticas");

    await remote("sudoku", { status: "completed", elapsedMs: 252_000 });
    await press();
    expect(router.push).toHaveBeenLastCalledWith("/estatisticas");
  });

  it("T-MOB-S1272 keeps the streak's place until the number lands", async () => {
    await local({}, { "/streak": never }, keeping(finished()));
    const card = screen.getByTestId("streak-card", hidden);
    expect(card.props["aria-hidden"]).toBe(true);
    expect(within(card).queryByText(/\d/, hidden)).toBeNull();
    expect(screen.getAllByTestId("tape", hidden)).toHaveLength(2);
  });

  it("T-MOB-S1291 says the streak is kept only when today counts for it", async () => {
    const counting = (todayCounts: boolean) =>
      local(
        {},
        { "/streak": answers({ date: TODAY, streak: 2, todayCounts }) },
        keeping(finished()),
      );
    const kept = await counting(true);
    expect(screen.getByText(conclusion.streak.maintained)).toBeOnTheScreen();
    await kept.close();
    await counting(false);
    expect(screen.getByLabelText("sequência de 2 dias")).toBeOnTheScreen();
    expect(screen.queryByText(conclusion.streak.maintained)).toBeNull();
  });

  it("T-MOB-S1273 has no streak card when the day could not be read", async () => {
    await local(
      {},
      { "/day": noAnswer, "/streak": noAnswer },
      keeping(finished()),
    );
    expect(screen.queryByTestId("streak-card", hidden)).toBeNull();
  });
});

describe("the numbers", () => {
  it("T-MOB-S1274 are blank while asked, then today's bar and the closing line", async () => {
    let resolve: (response: Promise<Response>) => void = () => {};
    const slow = new Promise<Response>((done) => {
      resolve = done;
    });
    const { api } = await local(
      {},
      { "/stats": () => slow },
      keeping(finished()),
    );
    const stats = () => screen.getByTestId("conclusion-stats", hidden);
    expect(stats().props["aria-hidden"]).toBe(true);
    expect(within(stats()).queryByText("01:01", hidden)).toBeNull();

    resolve(reply(200, statsWith()));
    await wait();
    expect(stats().props["aria-hidden"]).toBe(false);
    expect(screen.getByText("01:01")).toBeOnTheScreen();
    const today = timeBucketIndex("binairo", 252_000);
    expect(flat(screen.getByTestId(`bucket-bar-${today}`))).toMatchObject({
      height: 56,
      backgroundColor: light.accentBinairo,
    });
    expect(screen.getByText(conclusion.closingFaster)).toBeOnTheScreen();
    expect(api.to("/stats")).toHaveLength(1);
  });

  it("T-MOB-S1275 are not asked before the server holds the game", async () => {
    const { api } = await local(
      {},
      { "/stats": answers(statsWith()) },
      keeping(finished({ pendingSync: true, syncOutcome: "pending" })),
    );
    expect(api.to("/stats")).toHaveLength(0);
    expect(screen.getByText(conclusion.sync.pending)).toBeOnTheScreen();
    expect(screen.queryByTestId("streak-card", hidden)).toBeNull();
    expect(screen.queryByTestId("conclusion-stats", hidden)).toBeNull();
  });

  it("T-MOB-S1276 go when they could not be had, and come back with the network", async () => {
    const { api } = await local(
      {},
      {
        "/stats": noAnswer,
        "/app/status": answers({ updateRequired: false }),
      },
      keeping(finished()),
    );
    expect(screen.queryByTestId("conclusion-stats", hidden)).toBeNull();
    api.routes["/stats"] = answers(statsWith());
    await wait(5_000);
    expect(screen.getByTestId("conclusion-stats")).toBeOnTheScreen();
    expect(api.to("/stats")).toHaveLength(2);
  });

  it("T-MOB-S1277 put a Termo's tries on today's row", async () => {
    await remote(
      "termo",
      { status: "completed" },
      { "/stats": answers(statsOf(3)) },
    );
    expect(flat(screen.getByTestId("guess-bar-2"))).toMatchObject({
      width: "100%",
      backgroundColor: light.accentTermo,
    });
    expect(screen.getByTestId("guess-6")).toHaveProp(
      "accessibilityLabel",
      messages.stats.termo.failAria(0),
    );
  });
});

describe("a loss", () => {
  const numbers = (): StatsResponse => ({
    ...statsWith(),
    termo: { solved: 4, distribution: [0, 1, 0, 0, 0, 0, 2] },
  });
  const lit = (bar: RegExp, accent: string) =>
    screen
      .getAllByTestId(bar)
      .filter((each) => flat(each).backgroundColor === accent)
      .map((each) => each.props.testID as string);

  const record = {
    v: 1,
    date: TODAY,
    elapsedMs: 252_000,
    hintsUsed: 0,
    concluded: true,
    pendingSync: false,
    syncOutcome: "recorded",
  } as const;
  const lostField = () =>
    local(
      { game: "minesweeper", outcome: games.minesweeper.conclusion.played },
      { "/stats": answers(numbers()) },
      {
        before: (app) =>
          void app.writePlayRecord({
            ...record,
            game: "minesweeper",
            entries: Array.from({ length: 160 }, () => 0),
            hit: 5,
          }),
      },
    );
  const lostWord = () =>
    local(
      { game: "termo", outcome: termoOutcome(null) },
      { "/stats": answers(numbers()) },
      keeping({
        ...record,
        game: "termo",
        guesses: Array.from({ length: 6 }, () => ({
          guess: "raios",
          tiles: [...evaluateGuess("raios", "termo")],
        })),
        answer: "termo",
        outcome: "lost",
      }),
    );

  it.each([
    ["here", lostField],
    [
      "elsewhere",
      () =>
        remote(
          "minesweeper",
          { status: "played" },
          { "/stats": answers(numbers()) },
        ),
    ],
  ])(
    "T-MOB-S1288 of a timed game, %s, lights no bar and compares no time",
    async (_, show) => {
      await show();
      expect(screen.getByTestId("conclusion-stats")).toBeOnTheScreen();
      expect(lit(/^bucket-bar-/, light.accentMinesweeper)).toEqual([]);
      expect(screen.queryByText(conclusion.closingFaster)).toBeNull();
      expect(screen.queryByText(conclusion.closingSlower)).toBeNull();
      expect(
        within(screen.getByTestId("chip-minesweeper")).getByText("jogado"),
      ).toBeOnTheScreen();
    },
  );

  it.each([
    ["here", lostWord],
    [
      "elsewhere",
      () =>
        remote("termo", { status: "played" }, { "/stats": answers(numbers()) }),
    ],
  ])("T-MOB-S1289 of a Termo, %s, lights the row of the X", async (_, show) => {
    await show();
    expect(lit(/^guess-bar-/, light.accentTermo)).toEqual(["guess-bar-6"]);
  });

  it("T-MOB-S1290 with no record left is not offered as a timed win", async () => {
    await local({
      game: "minesweeper",
      outcome: games.minesweeper.conclusion.played,
    });
    expect(shareButton()).toBeNull();
  });
});

describe("a game that ended elsewhere", () => {
  const claims = {
    full: { status: "completed", elapsedMs: 252_000, hintsUsed: 1 },
    partial: { status: "completed", elapsedMs: 252_000 },
    none: { status: "completed" },
  } as const;

  it.each(
    DAY_GAMES.filter((game) => game !== "termo").flatMap((game) =>
      (["full", "partial", "none"] as const).map(
        (numbers) => [game, numbers] as const,
      ),
    ),
  )(
    "T-MOB-S1278 %s with %s numbers shows them and offers no share",
    async (game, numbers) => {
      const { said } = await remote(game, claims[numbers]);
      const { title } = games[game].conclusion;
      const spoken = {
        full: conclusion.stampAria(title, "04:12", 1),
        partial: conclusion.remote.stampTimeAria(title, "04:12"),
        none: conclusion.remote.stampBareAria(title),
      }[numbers];
      expect(screen.getByLabelText(spoken)).toBeOnTheScreen();
      expect(said()).toEqual([conclusion.remote.completedBody]);
      expect(shareButton()).toBeNull();
      expect(screen.queryByTestId("picture")).toBeNull();
      expect(screen.queryByTestId("finished-minefield")).toBeNull();
      expect(screen.getByTestId("streak-card")).toBeOnTheScreen();
    },
  );

  it.each([
    [{ status: "completed" }, "3/6", "Concluído"],
    [{ status: "played" }, "X/6", "Jogado"],
  ] as const)(
    "T-MOB-S1279 a Termo's stamp is worked out from the numbers (%#)",
    async (claim, tries, label) => {
      await remote("termo", claim, { "/stats": answers(statsOf(3)) });
      const stamp = within(screen.getByTestId("round-stamp"));
      expect(stamp.getByText(tries)).toBeOnTheScreen();
      expect(stamp.getByText(label)).toBeOnTheScreen();
      expect(shareButton()).toBeNull();
      expect(screen.queryByText(games.termo.dayWord.lead)).toBeNull();
    },
  );

  it("T-MOB-S1280 a Termo with no numbers has a bare stamp", async () => {
    await remote(
      "termo",
      { status: "completed" },
      { "/stats": () => reply(500, {}) },
    );
    expect(
      screen.getByLabelText(conclusion.remote.stampBareAria("Termo")),
    ).toHaveTextContent("Concluído");
    expect(screen.queryByTestId("conclusion-stats", hidden)).toBeNull();
  });

  it("T-MOB-S1281 the streak card is red paper with the server's number", async () => {
    await remote("binairo", claims.full);
    const card = within(screen.getByTestId("streak-card"));
    expect(flat(card.getByText("3")).color).toBe(light.accentApp);
    expect(flat(card.getByTestId("raised-shadow")).backgroundColor).toBe(
      alpha(light.accentApp, 0.25),
    );
  });
});

describe("on the daily's own screen", () => {
  const { solution } = generateBinairo({ seed: 488, weekday: 1 });
  const [first, second] = solution.flatMap((v, i) => (v === 1 ? [i] : [])) as [
    number,
    number,
  ];
  const puzzle = (date: string): DailyBinairoResponse => ({
    game: "binairo",
    date,
    size: 8,
    givens: solution.map((v, i) => (i === first || i === second ? null : v)),
  });

  it("T-MOB-S1282 asks for the numbers once the win is recorded", async () => {
    const { api } = await openDaily(puzzle(TODAY), {
      "/completions": noAnswer,
      "/stats": answers(statsWith()),
    });
    await measure();
    await write(first, "1");
    await write(second, "1");
    await wait(3_000);
    expect(api.to("/stats")).toHaveLength(0);
    api.routes["/completions"] = record;
    await wait(10_000);
    expect(screen.getByTestId("conclusion-stats")).toBeOnTheScreen();
    expect(api.to("/stats")).toHaveLength(1);
  });

  it("T-MOB-S1283 yesterday's game done elsewhere keeps its chip after midnight", async () => {
    jest.setSystemTime(new Date("2026-12-24T15:00:00Z"));
    const { refreshDay } = await openDaily(puzzle(YESTERDAY), {
      "/day": answers(
        aDay(YESTERDAY, {
          binairo: { status: "completed", elapsedMs: 252_000 },
        }),
      ),
    });
    await refreshDay(aDay(TODAY));
    expect(
      within(screen.getByTestId("chip-binairo")).getByText("04:12"),
    ).toBeOnTheScreen();
    expect(
      screen.getByRole("button", { name: conclusion.ctaHome }),
    ).toBeOnTheScreen();
  });
});

describe("what the game leaves behind", () => {
  const picture: Parameters<typeof openDaily>[0] = {
    game: "nonogram",
    date: TODAY,
    size: 5,
    clues: {
      size: 5,
      rows: [[2], [], [], [], []],
      cols: [[1], [1], [], [], []],
    },
  };
  const named = {
    status: "completed",
    motifName: "Gato",
    motifTones: `kk${".".repeat(23)}`,
  } as const;
  const wipe = () => screen.queryByTestId("wipe", hidden);

  it("T-MOB-S1284 a Nonogram shows its picture, named and coloured by the server", async () => {
    const { api, reopen, close } = await openDaily(picture);
    await measure();
    await write(0, "fill");
    api.routes["/day"] = answers(aDay(TODAY, { nonogram: named }));
    await write(1, "fill");
    await wait(3_000);
    const { reveal } = games.nonogram;
    const art = () => screen.getByTestId("picture");
    expect(art()).toHaveProp("accessibilityLabel", reveal.namedAria("Gato"));
    expect(flat(art())).toMatchObject({ width: 104, height: 104 });
    expect(screen.getByText("Gato")).toBeOnTheScreen();
    expect(screen.getByText(reveal.lead)).toBeOnTheScreen();
    expect(wipe()).not.toBeNull();
    expect(flat(screen.getByTestId("picture-settle"))).toMatchObject({
      transform: [{ rotate: "-2deg" }],
      animationDelay: 150,
    });
    await close();

    await reopen();
    await wait();
    expect(screen.getByText("Gato")).toBeOnTheScreen();
    expect(wipe()).toBeNull();
    expect(flat(screen.getByTestId("picture-settle"))).toHaveProperty(
      "animationName",
    );
  });

  it("T-MOB-S1285 a picture lies still when motion is reduced", async () => {
    const { api } = await openDaily(
      picture,
      {},
      {
        before: () => motion(true),
      },
    );
    await measure();
    await write(0, "fill");
    api.routes["/day"] = answers(aDay(TODAY, { nonogram: named }));
    await write(1, "fill");
    await wait(3_000);
    expect(flat(screen.getByTestId("picture-settle"))).not.toHaveProperty(
      "animationName",
    );
    expect(wipe()).toBeNull();
  });

  it("T-MOB-S1286 a Campo Minado shows its finished field inside the card", async () => {
    await openDaily({
      game: "minesweeper",
      date: TODAY,
      rows: 16,
      columns: 10,
      mines: Array.from({ length: 160 }, (_, i) =>
        [8, 18, 19, 148, 149, 158].includes(i) ? 1 : 0,
      ),
      start: 0,
    });
    await measure();
    await fireEvent(screen.getByTestId("cell-148"), "accessibilityTap");
    await wait(3_000);
    const field = screen.getByTestId("finished-minefield");
    expect(flat(field.children[0] as typeof field).width).toBe(218);
  });
});
