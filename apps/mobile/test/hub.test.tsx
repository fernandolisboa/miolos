import type { DayResponse, Game } from "@miolos/core";
import { DAY_GAMES } from "@miolos/play/play/day-games";
import { evaluateGuess } from "@miolos/games/termo";
import { BLANK_VALUE } from "@miolos/play/play/blank-value";
import { THUMBNAILS } from "@miolos/play/hub/thumbnails";
import { messages, playRoutes } from "@miolos/play/i18n";
import { dark, light } from "@miolos/ui/tokens";
import { act, fireEvent, screen, within } from "@testing-library/react-native";
import { router, useIsFocused } from "expo-router";
import * as SecureStore from "expo-secure-store";
import { readdirSync } from "node:fs";
import { join } from "node:path";

import { copy } from "../src/copy";
import { alpha } from "../src/theme";
import { aDay, NOON_TODAY, TODAY, YESTERDAY } from "./a-day";
import {
  bearerOf,
  held,
  never,
  noAnswer,
  reply,
  type Route,
  type Sent,
} from "./api";
import { statsOf } from "./a-stats";
import { finishedGame } from "./finished-game";
import type { launch } from "./launch";
import { answers, flat, hidden, inks, open, wait } from "./open-screen";

const mockFlags = { devScreens: false };

jest.setTimeout(60_000);
jest.mock("../src/dev/flags", () => ({ flags: mockFlags }));

const streakOf = (streak: number) =>
  answers({ date: TODAY, streak, todayCounts: streak > 0 });

const left = (...games: readonly Game[]): DayResponse =>
  aDay(
    TODAY,
    Object.fromEntries(
      DAY_GAMES.filter((game) => !games.includes(game)).map((game) => [
        game,
        { status: "completed" },
      ]),
    ),
  );
const cardsBut = (...games: readonly Game[]) =>
  DAY_GAMES.filter((game) => !games.includes(game)).map(
    (game) => `card-${game}`,
  );

let theme: "light" | "dark";
const openHoje = (
  routes: Record<string, Route>,
  stored?: DayResponse,
  before?: (app: ReturnType<typeof launch>) => void,
) =>
  open({
    page: () =>
      jest.requireActual<typeof import("../src/hub/hoje")>("../src/hub/hoje")
        .Hoje,
    routes,
    stored,
    theme,
    before,
  });

const cards = () =>
  screen
    .queryAllByTestId(/^card-(?!row)/)
    .map(({ props }) => props.testID as string);
const doneRows = () =>
  screen
    .queryAllByTestId(/^done-(?!chip|swatch|today)/)
    .map(({ props }) => props.testID as string);

beforeEach(() => {
  jest.useFakeTimers({ now: NOON_TODAY });
  jest.clearAllMocks();
  mockFlags.devScreens = false;
  jest.mocked(useIsFocused).mockReturnValue(true);
  theme = "light";
});

afterEach(() => {
  jest.useRealTimers();
});

describe("the cards", () => {
  it.each([1, 2, 3, 4, 5, 6, 7])(
    "T-MOB-S1167 %i cards go two to a row, and an odd last one takes a whole row",
    async (count) => {
      const day = left(...DAY_GAMES.slice(0, count));
      await openHoje({ "/day": answers(day) }, day);

      const rows = screen.getAllByTestId("card-row");
      const perRow = rows.map(
        (row) => within(row).getAllByTestId(/^card-/).length,
      );
      const odd = count % 2 === 1;
      expect(perRow).toEqual([
        ...Array.from({ length: Math.floor(count / 2) }, () => 2),
        ...(odd ? [1] : []),
      ]);
      expect(rows.map(flat)).toEqual(
        rows.map(() => ({ flexDirection: "row", gap: 16 })),
      );
      DAY_GAMES.slice(0, count).forEach((game, at) => {
        const alone = odd && at === count - 1;
        const { description, name, kicker } = messages.games[game];
        const card = within(screen.getByTestId(`card-${game}`));
        expect(card.getByText(name)).toBeOnTheScreen();
        expect(card.getByText(kicker)).toBeOnTheScreen();
        expect(card.getAllByTestId("thumbnail-cell", hidden)).toHaveLength(
          THUMBNAILS[game].cells.length,
        );
        expect(card.queryByText(description) !== null).toBe(alone);
        expect(
          flat(card.getAllByTestId("raised-face", hidden)[0]!),
        ).toMatchObject({
          flexDirection: alone ? "row" : "column",
          flexGrow: 1,
        });
        expect(flat(screen.getByTestId(`card-${game}`))).toMatchObject({
          flex: 1,
        });
      });
    },
  );

  it("T-MOB-S1167a the tilt follows the card's place, and a lone card leans half as much", async () => {
    const day = left("termo", "binairo", "queens");
    await openHoje({ "/day": answers(day) }, day);
    const tilts = ["termo", "binairo", "queens"].map((game) => {
      const card = screen.getByTestId(`card-${game}`);
      const tape = within(card).getByTestId("tape", hidden);
      return [flat(tape.parent!).transform, flat(tape).transform];
    });
    expect(tilts).toEqual([
      [[{ rotate: "-0.8deg" }], [{ rotate: "-4deg" }]],
      [[{ rotate: "0.6deg" }], [{ rotate: "3deg" }]],
      [[{ rotate: "-0.25deg" }], [{ rotate: "-3deg" }]],
    ]);
  });

  it.each([
    ["light", light],
    ["dark", dark],
  ] as const)(
    "T-MOB-S1167b Jogar opens the game, in the %s accent",
    async (scheme, palette) => {
      theme = scheme;
      await openHoje({ "/day": answers(aDay(TODAY)) });
      const play = screen.getByRole("link", { name: "Jogar Binairo" });
      expect(flat(play)).toMatchObject({
        minHeight: 44,
        backgroundColor: palette.accentBinairo,
        borderRadius: 6,
      });
      expect(flat(within(play).getByText("Jogar")).color).toBe(
        palette.paperDesk,
      );
      await fireEvent.press(play);
      expect(router.push).toHaveBeenLastCalledWith("/binairo");
    },
  );

  it("T-MOB-S1168 deals every game of the day, and each one has a screen", async () => {
    await openHoje({ "/day": answers(aDay(TODAY)) });
    expect(cards()).toEqual(cardsBut());
    const screens = readdirSync(join(__dirname, "../src/app")).map((file) =>
      file.replace(".tsx", ""),
    );
    expect(screens).toEqual(
      expect.arrayContaining(
        DAY_GAMES.map((game) => playRoutes[game].slice(1)),
      ),
    );
  });
});

describe("Feitos hoje", () => {
  const done = aDay(TODAY, {
    binairo: { status: "completed", elapsedMs: 252_000 },
    minesweeper: { status: "played" },
  });

  it("T-MOB-S1169 lists what was done when Hoje opened, with its time and stamp", async () => {
    await openHoje({ "/day": answers(done) }, done);

    expect(cards()).toEqual(cardsBut("binairo", "minesweeper"));
    expect(doneRows()).toEqual(["done-binairo", "done-minesweeper"]);
    const won = screen.getByRole("link", {
      name: "Binairo concluído em 04:12",
    });
    expect(flat(won)).toMatchObject({ minHeight: 52, flexDirection: "row" });
    expect(within(won).getByText("04:12")).toBeOnTheScreen();
    expect(within(won).getByText("Feito")).toBeOnTheScreen();
    expect(flat(within(won).getByTestId("done-chip"))).toMatchObject({
      borderColor: light.accentBinairo,
      borderWidth: 1.5,
    });
    expect(flat(within(won).getByTestId("done-swatch"))).toMatchObject({
      width: 10,
      height: 10,
      backgroundColor: light.accentBinairo,
    });
    const lost = screen.getByRole("link", { name: "Campo Minado jogado" });
    expect(within(lost).getByText("Jogado")).toBeOnTheScreen();
    expect(flat(screen.getByTestId("done-minesweeper"))).toMatchObject({
      borderTopWidth: 1,
    });
    expect(flat(screen.getByTestId("done-binairo"))).toEqual({});
    await fireEvent.press(won);
    expect(router.push).toHaveBeenLastCalledWith("/binairo");
  });

  it("T-MOB-S1169b says Feito no longer when the server takes a game back", async () => {
    const { refreshDay } = await openHoje({ "/day": answers(done) }, done);
    await refreshDay(aDay(TODAY));
    const row = screen.getByRole("link", { name: "Binairo" });
    expect(within(row).queryByText("Feito")).toBeNull();
    expect(doneRows()).toEqual(["done-binairo", "done-minesweeper"]);
  });

  it("T-MOB-S1170 a game done while Hoje is in front stays in its place", async () => {
    const { refreshDay } = await openHoje({ "/day": answers(aDay(TODAY)) });
    await refreshDay(done);

    expect(cards()).toEqual(cardsBut());
    expect(doneRows()).toEqual([]);
    const stamp = screen.getByRole("link", {
      name: "Binairo concluído em 04:12",
    });
    expect(flat(stamp)).toMatchObject({ minHeight: 44 });
    expect(within(stamp).getByText("04:12")).toBeOnTheScreen();
    await fireEvent.press(stamp);
    expect(router.push).toHaveBeenLastCalledWith("/binairo");
  });

  it("T-MOB-S1170a a game done behind another screen has already moved on the way back", async () => {
    const { refreshDay, redraw } = await openHoje({
      "/day": answers(aDay(TODAY)),
    });
    jest.mocked(useIsFocused).mockReturnValue(false);
    await redraw();
    await refreshDay(done);
    expect(doneRows()).toEqual(["done-binairo", "done-minesweeper"]);

    jest.mocked(useIsFocused).mockReturnValue(true);
    await redraw();
    expect(cards()).toEqual(cardsBut("binairo", "minesweeper"));
    expect(doneRows()).toEqual(["done-binairo", "done-minesweeper"]);
  });

  it("T-MOB-S1170b a new day deals every card again, with Hoje in front", async () => {
    const yesterday = {
      ...done,
      date: YESTERDAY,
    };
    jest.setSystemTime(new Date("2026-12-24T15:00:00Z"));
    const { refreshDay } = await openHoje(
      { "/day": answers(yesterday) },
      yesterday,
    );
    expect(doneRows()).toEqual(["done-binairo", "done-minesweeper"]);

    await refreshDay(aDay(TODAY));
    expect(cards()).toEqual(cardsBut());
    expect(doneRows()).toEqual([]);
  });
});

describe("the guesses of a done Termo", () => {
  const won = aDay(TODAY, { termo: { status: "completed" } });
  const tries = "Termo concluído em 3 de 6 tentativas";
  const chip = (id: string) =>
    within(screen.getByTestId(id)).getByRole("link").props
      .accessibilityLabel as string;

  it("T-MOB-S1236 are on the card and on the row, from one answer of the server", async () => {
    const { api, refreshDay, redraw } = await openHoje({
      "/day": answers(aDay(TODAY)),
      "/stats": answers(statsOf(3)),
    });
    expect(api.to("/stats")).toHaveLength(0);
    await refreshDay(won);
    const card = within(screen.getByTestId("card-termo"));
    expect(card.getByText("3/6")).toBeOnTheScreen();
    expect(chip("card-termo")).toBe(tries);

    jest.mocked(useIsFocused).mockReturnValue(false);
    await redraw();
    const row = within(screen.getByTestId("done-termo"));
    expect(row.getByText("3/6")).toBeOnTheScreen();
    expect(chip("done-termo")).toBe(tries);
    expect(api.to("/stats")).toHaveLength(1);
  });

  it("T-MOB-S1236a wait for the server to hold the game, and for its answer", async () => {
    const answer = held();
    const { api, refreshDay } = await openHoje(
      { "/day": answers(aDay(TODAY)), "/stats": answer.route },
      aDay(TODAY),
      (app) => {
        app.writePlayRecord({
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
        });
      },
    );
    const row = () => within(screen.getByTestId("done-termo"));
    expect(row().getByText("Feito")).toBeOnTheScreen();
    expect(chip("done-termo")).toBe("Termo concluído");
    expect(row().queryByText(BLANK_VALUE)).toBeNull();
    expect(api.to("/stats")).toHaveLength(0);

    await refreshDay(won);
    expect(row().getByText(BLANK_VALUE)).toBeOnTheScreen();
    answer.resolve(reply(200, statsOf(3)));
    await wait();
    expect(row().getByText("3/6")).toBeOnTheScreen();
  });

  it("T-MOB-S1236b are asked for again when the network returns and on the next visit", async () => {
    const { api, refreshDay, redraw } = await openHoje(
      { "/day": noAnswer, "/stats": noAnswer },
      won,
    );
    expect(chip("done-termo")).toBe("Termo concluído");
    expect(screen.queryByText(BLANK_VALUE)).toBeNull();
    expect(api.to("/stats")).toHaveLength(0);

    api.routes["/stats"] = () => reply(500, {});
    await refreshDay(won);
    expect(api.to("/stats")).toHaveLength(1);
    expect(chip("done-termo")).toBe("Termo concluído");
    expect(screen.queryByText(BLANK_VALUE)).toBeNull();

    api.routes["/stats"] = answers(statsOf(3));
    jest.mocked(useIsFocused).mockReturnValue(false);
    await redraw();
    expect(api.to("/stats")).toHaveLength(1);
    jest.mocked(useIsFocused).mockReturnValue(true);
    await redraw();
    await wait();
    expect(chip("done-termo")).toBe(tries);
  });

  it("T-MOB-S1236f are asked for again when only they were lost with the network", async () => {
    const { api } = await openHoje(
      {
        "/day": answers(won),
        "/stats": noAnswer,
        "/app/status": answers({ updateRequired: false }),
      },
      won,
    );
    expect(chip("done-termo")).toBe("Termo concluído");
    api.routes["/stats"] = answers(statsOf(3));
    await wait(5_000);
    expect(chip("done-termo")).toBe(tries);
    expect(api.to("/stats")).toHaveLength(2);
  });

  it("T-MOB-S1287 are not asked for while Hoje is covered, and are asked for on return", async () => {
    jest.mocked(useIsFocused).mockReturnValue(false);
    const { api, redraw } = await openHoje(
      { "/day": answers(won), "/stats": answers(statsOf(3)) },
      won,
    );
    await wait();
    expect(api.to("/stats")).toHaveLength(0);

    jest.mocked(useIsFocused).mockReturnValue(true);
    await redraw();
    await wait();
    expect(api.to("/stats")).toHaveLength(1);
  });

  it("T-MOB-S1236c stay in place when the network goes", async () => {
    const { api, app } = await openHoje(
      { "/day": answers(won), "/stats": answers(statsOf(3)) },
      won,
    );
    api.routes["/day"] = noAnswer;
    await act(() => {
      app.refreshServerDay();
    });
    await wait();
    expect(screen.getByText(/^Sem conexão\./)).toBeOnTheScreen();
    expect(chip("done-termo")).toBe(tries);
  });

  it("T-MOB-S1236d are neither asked for nor shown after a loss", async () => {
    const lost = aDay(TODAY, { termo: { status: "played" } });
    const { api } = await openHoje(
      { "/day": answers(lost), "/stats": answers(statsOf(null)) },
      lost,
    );
    expect(chip("done-termo")).toBe("Termo jogado");
    expect(api.to("/stats")).toHaveLength(0);
  });

  it("T-MOB-S1236e are not lost to an older request that fails late", async () => {
    const slow = held();
    const { api, redraw } = await openHoje(
      { "/day": answers(won), "/stats": slow.route },
      won,
    );
    api.routes["/stats"] = answers(statsOf(3));
    jest.mocked(useIsFocused).mockReturnValue(false);
    await redraw();
    expect(api.to("/stats")).toHaveLength(1);
    jest.mocked(useIsFocused).mockReturnValue(true);
    await redraw();
    await wait();
    expect(chip("done-termo")).toBe(tries);

    slow.resolve(reply(500, {}));
    await wait();
    expect(chip("done-termo")).toBe(tries);
    expect(api.to("/stats")).toHaveLength(2);
  });
});

describe("the header", () => {
  it("T-MOB-S1813 keeps the year with the word before it, so it never wraps alone", async () => {
    await openHoje({ "/day": answers(aDay(TODAY)) });
    expect(
      within(screen.getByTestId("date")).getByText(/^25 de dezembro/).props
        .children,
    ).toBe("25 de dezembro de\u00a02026");
  });

  it("T-MOB-S1171 writes the server's day, and counts the games won out of the site's seven", async () => {
    await openHoje({
      "/day": answers(
        aDay(TODAY, {
          sudoku: { status: "completed", elapsedMs: 1 },
          minesweeper: { status: "played" },
        }),
      ),
    });
    const date = within(screen.getByTestId("date"));
    expect(date.getByText("sexta-feira,")).toBeOnTheScreen();
    expect(date.getByText("25 de dezembro de 2026")).toBeOnTheScreen();
    expect(flat(date.getByText("sexta-feira,"))).toMatchObject({
      fontFamily: "Fraunces-450-20",
      fontSize: 19,
      color: light.ink,
    });
    expect(screen.getByText("1 de 7 concluídos")).toBeOnTheScreen();
    expect(screen.queryByTestId(/^day-mark/)).toBeNull();
    expect(screen.getByText(messages.brand.tagline)).toBeOnTheScreen();
  });

  it.each([
    [4, "full", "Dia Cheio", 1.5, undefined],
    [7, "perfect", "Dia Perfeito", 1, 1],
  ] as const)(
    "T-MOB-S1171a %i wins stamp the day as %s",
    async (wins, mark, words, line, outer) => {
      theme = "dark";
      const won = Object.fromEntries(
        DAY_GAMES.slice(0, wins).map((game) => [
          game,
          { status: "completed", elapsedMs: 1 },
        ]),
      );
      await openHoje({ "/day": answers(aDay(TODAY, won)) });
      const stamp = screen.getByTestId(`day-mark-${mark}`);
      expect(flat(within(stamp).getByText(words)).color).toBe(dark.ink);
      expect(flat(stamp)).toMatchObject({
        transform: [{ rotate: "-2deg" }],
        ...(outer === undefined ? {} : { borderWidth: outer, padding: 1 }),
      });
      expect(flat(within(stamp).getByText(words).parent!)).toMatchObject({
        borderWidth: line,
        borderColor: dark.ink,
      });
    },
  );

  it.each([
    ["light", light],
    ["dark", dark],
  ] as const)(
    "T-MOB-S1172 the %s streak stamp keeps its place with no number until the server answers",
    async (scheme, palette) => {
      theme = scheme;
      const { api, refreshDay } = await openHoje({
        "/day": answers(aDay(TODAY)),
        "/streak": noAnswer,
      });
      const stamp = () => screen.getByTestId("streak-stamp", hidden);
      expect(stamp().props["aria-hidden"]).toBe(true);
      expect(screen.getByTestId("streak-days", hidden).children).toEqual([
        "\u00A0",
      ]);
      expect(within(stamp()).getByText("sequência", hidden)).toBeOnTheScreen();

      api.routes["/streak"] = streakOf(12);
      await refreshDay(aDay(TODAY));
      expect(screen.getByLabelText("sequência de 12 dias")).toBe(stamp());
      expect(flat(within(stamp()).getByText("12"))).toMatchObject({
        fontFamily: "Fraunces-600-30",
        fontSize: 30,
        color: palette.accentApp,
      });
      expect(flat(within(stamp()).getByTestId("raised-face"))).toMatchObject({
        backgroundColor: palette.paperDesk,
        borderColor: palette.accentApp,
        borderWidth: 1.5,
      });
    },
  );

  it("T-MOB-S1172c reads the streak again for the account that replaced a dead one", async () => {
    const dead = "d".repeat(43);
    let gone = false;
    const refused = (sent: Sent) => gone && bearerOf(sent) === dead;
    const { app } = await openHoje(
      {
        "/day": (sent) =>
          refused(sent)
            ? reply(401, { error: "no-session" })
            : reply(200, aDay(TODAY)),
        "/streak": (sent) =>
          reply(200, {
            date: TODAY,
            streak: bearerOf(sent) === dead ? 5 : 0,
            todayCounts: false,
          }),
      },
      undefined,
      () =>
        void SecureStore.setItemAsync("miolos.session.api.example.test", dead),
    );
    expect(screen.getByLabelText("sequência de 5 dias")).toBeOnTheScreen();

    gone = true;
    await act(() => {
      app.refreshServerDay();
    });
    await wait();
    expect(screen.getByLabelText("sequência de 0 dias")).toBeOnTheScreen();
  });

  it("T-MOB-S1172d drops the dead account's streak when the new one has no answer yet", async () => {
    const dead = "d".repeat(43);
    let gone = false;
    const { app } = await openHoje(
      {
        "/day": (sent) =>
          gone && bearerOf(sent) === dead
            ? reply(401, { error: "no-session" })
            : reply(200, aDay(TODAY)),
        "/streak": (sent) => {
          if (bearerOf(sent) !== dead) {
            throw new TypeError("Network request failed");
          }
          return reply(200, { date: TODAY, streak: 5, todayCounts: false });
        },
      },
      undefined,
      () =>
        void SecureStore.setItemAsync("miolos.session.api.example.test", dead),
    );
    expect(screen.getByLabelText("sequência de 5 dias")).toBeOnTheScreen();

    gone = true;
    await act(() => {
      app.refreshServerDay();
    });
    await wait();
    expect(screen.queryByLabelText(/^sequência de/)).toBeNull();
  });

  it("T-MOB-S1172e never shows yesterday's streak under today's date", async () => {
    const { api, refreshDay } = await openHoje({
      "/day": answers(aDay(YESTERDAY)),
      "/streak": streakOf(5),
    });
    expect(screen.getByLabelText("sequência de 5 dias")).toBeOnTheScreen();

    api.routes["/streak"] = noAnswer;
    await refreshDay(aDay(TODAY));
    expect(screen.getByText("25 de dezembro de 2026")).toBeOnTheScreen();
    expect(screen.queryByLabelText(/^sequência de/)).toBeNull();
  });

  it.each([
    [320, 38],
    [374, 38],
    [375, 20],
    [430, 20],
  ])(
    "T-MOB-S1171b at %i wide the meta line keeps %i of height",
    async (width, height) => {
      await openHoje({ "/day": answers(aDay(TODAY)) }, undefined, () => {
        const { Dimensions } =
          jest.requireActual<typeof import("react-native")>("react-native");
        jest
          .spyOn(Dimensions, "get")
          .mockReturnValue({ width, height: 800, scale: 2, fontScale: 1 });
      });
      expect(flat(screen.getByTestId("progress")).minHeight).toBe(height);
    },
  );

  it("T-MOB-S1172a a streak of zero is said only when the server says it", async () => {
    await openHoje({
      "/day": answers(aDay(TODAY)),
      "/streak": streakOf(0),
    });
    expect(screen.getByLabelText("sequência de 0 dias")).toBeOnTheScreen();
  });
});

it("T-MOB-S1172b every word on the dark Hoje is in the dark theme's ink, at the site's size", async () => {
  theme = "dark";
  const { games } = left("binairo");
  const day = aDay(TODAY, {
    ...games,
    sudoku: { status: "completed", elapsedMs: 61_000 },
    minesweeper: { status: "played" },
  });
  await openHoje(
    {
      "/day": answers(day),
      "/streak": streakOf(2),
      "/stats": answers(statsOf(3)),
    },
    day,
  );
  const { ink, ink2, accentApp, paperDesk } = dark;
  expect(inks()).toEqual([
    ["Miolos", ink, 28],
    [messages.brand.tagline, ink2, 12],
    ["sexta-feira,", ink, 19],
    ["25 de dezembro de\u00a02026", ink, 19],
    ["5 de 7 concluídos", ink2, 12],
    ["Dia Cheio", ink, 11],
    ["2", accentApp, 30],
    ["sequência", accentApp, 11],
    [copy.fromSite.invite, ink, 14],
    ["Lógica", ink2, 11],
    ["Binairo", ink, 20],
    [messages.games.binairo.description, ink2, 13],
    ["Jogar", paperDesk, 14],
    ["Feitos hoje", ink2, 11],
    ["Termo", ink, 17],
    ["3/6", ink2, 13],
    ["Feito", ink, 11],
    ["Cruzadinha", ink, 17],
    ["Feito", ink, 11],
    ["Sudoku", ink, 17],
    ["01:01", ink2, 13],
    ["Feito", ink, 11],
    ["Nonogram", ink, 17],
    ["Feito", ink, 11],
    ["Rainhas", ink, 17],
    ["Feito", ink, 11],
    ["Campo Minado", ink, 17],
    ["Jogado", ink, 11],
    ["Sem fim", ink2, 11],
    ["Modo livre", ink, 22],
    [messages.hoje.links.freePlayLead, ink2, 13],
    ["Passado", ink2, 11],
    ["Arquivo", ink, 22],
    [messages.hoje.links.archiveLead, ink2, 13],
    [messages.brand.signOff, ink2, 13],
    [messages.hoje.footer.privacy, ink2, 13],
    [messages.hoje.footer.terms, ink2, 13],
    [messages.hoje.footer.company, ink2, 12],
  ]);
});

describe("the states of the day", () => {
  it("T-MOB-S1173 waits with no date, no link and no old day", async () => {
    const { said } = await openHoje({ "/day": never }, aDay(YESTERDAY));
    expect(screen.getByText("Buscando os jogos de hoje…")).toBeOnTheScreen();
    expect(said()).toEqual(["Buscando os jogos de hoje…"]);
    expect(within(screen.getByTestId("date")).queryByText(/./)).toBeNull();
    expect(flat(screen.getByTestId("date")).minHeight).toBe(2 * 48);
    expect(cards()).toEqual(cardsBut());
    expect(screen.queryByRole("link", { name: "Jogar Binairo" })).toBeNull();
    expect(screen.queryByText(/de 7 concluídos/)).toBeNull();
  });

  it.each([
    [
      noAnswer,
      "Sem conexão. Este é o dia 25 de dezembro; os jogos que você já abriu continuam aqui.",
    ],
    [
      () => reply(500, {}),
      "Não deu para atualizar agora. Este é o dia 25 de dezembro; os jogos que você já abriu continuam aqui.",
    ],
  ])(
    "T-MOB-S1174 shows the stored day with the reason it is stored (%#)",
    async (route, line) => {
      const { said } = await openHoje(
        { "/day": route, "/session": route, "/onboarding/state": route },
        aDay(TODAY),
      );
      expect(screen.getByText(line)).toBeOnTheScreen();
      expect(said()).toEqual([line]);
      expect(flat(screen.getByTestId("notice"))).toMatchObject({
        borderStyle: "dashed",
        borderColor: light.accentApp,
        backgroundColor: light.paperCard,
      });
      expect(
        screen.getByRole("link", { name: "Jogar Binairo" }),
      ).toBeOnTheScreen();
    },
  );

  it.each([
    [noAnswer, "Cadê a internet?", messages.freePlay.offline],
    [
      () => reply(500, {}),
      "Deu ruim do nosso lado.",
      "Não deu para buscar os jogos de hoje. Tente de novo daqui a pouco.",
    ],
  ])(
    "T-MOB-S1175 with nothing stored says why, keeps Modo livre, and tries again (%#)",
    async (route, title, body) => {
      const { api, said } = await openHoje({ "/day": route });
      expect(screen.getByRole("header", { name: title })).toBeOnTheScreen();
      expect(screen.getByText(body)).toBeOnTheScreen();
      expect(said()).toEqual(["Buscando os jogos de hoje…", title]);
      expect(cards()).toEqual([]);
      expect(screen.getByLabelText("Modo livre")).toBeOnTheScreen();

      api.routes["/day"] = answers(aDay(TODAY));
      await fireEvent.press(
        screen.getByRole("button", { name: "Tentar de novo" }),
      );
      await wait();
      expect(cards()).toEqual(cardsBut());
      expect(screen.queryByTestId("message-card")).toBeNull();
    },
  );
});

describe("the first visit", () => {
  const { onboarding } = messages;
  const newcomer = {
    "/day": answers(aDay(TODAY)),
    "/onboarding/state": answers({ show: true }),
    "/onboarding/seen": answers({ seen: true }),
  };

  it("T-MOB-S1211 introduces the day once, between the cards and Modo livre", async () => {
    const { api, close, reopen } = await openHoje(newcomer);
    expect(
      screen.getByRole("header", { name: onboarding.invitation }),
    ).toBeOnTheScreen();
    const texts = inks().map(([text]) => text);
    const at = (text: string) => texts.indexOf(text);
    expect(at("Jogar")).toBeLessThan(at(onboarding.invitation));
    expect(at(onboarding.dismiss)).toBeLessThan(at("Modo livre"));

    await fireEvent.press(
      screen.getByRole("button", { name: onboarding.dismiss }),
    );
    expect(screen.queryByTestId("onboarding")).toBeNull();
    await wait();
    expect(api.to("/onboarding/seen")).toMatchObject([
      { method: "POST", body: {} },
    ]);
    expect(cards()).toEqual(cardsBut());

    await close();
    api.routes["/onboarding/state"] = answers({ show: false });
    await reopen();
    expect(screen.queryByTestId("onboarding")).toBeNull();
  });

  it("T-MOB-S1520 a finished daily on this device takes the card away for good", async () => {
    const { api, app } = await openHoje(newcomer);
    app.writePlayRecord({
      ...finishedGame,
      date: TODAY,
      concluded: false,
      pendingSync: false,
    });
    await wait(1_000);
    expect(screen.getByTestId("onboarding")).toBeOnTheScreen();
    expect(api.to("/onboarding/seen")).toEqual([]);

    app.writePlayRecord({ ...finishedGame, date: TODAY, pendingSync: false });
    await wait(1_000);
    await wait(1_000);

    expect(screen.queryByTestId("onboarding")).toBeNull();
    expect(api.to("/onboarding/seen")).toHaveLength(1);
  });

  it.each([
    ["waits", never],
    ["cannot be reached", noAnswer],
    ["fails", () => reply(500, {})],
  ])(
    "T-MOB-S1212 stays away while the server %s, and Hoje plays on",
    async (_state, route) => {
      await openHoje({ ...newcomer, "/onboarding/state": route });
      expect(screen.queryByTestId("onboarding")).toBeNull();
      expect(
        screen.getByRole("link", { name: "Jogar Binairo" }),
      ).toBeOnTheScreen();
    },
  );

  it("T-MOB-S1212a comes when a launch with no network gets its first day", async () => {
    const { api } = await openHoje({
      ...newcomer,
      "/day": noAnswer,
      "/onboarding/state": noAnswer,
    });
    expect(screen.queryByTestId("onboarding")).toBeNull();
    Object.assign(api.routes, newcomer);
    await fireEvent.press(
      screen.getByRole("button", { name: "Tentar de novo" }),
    );
    await wait();
    expect(screen.getByTestId("onboarding")).toBeOnTheScreen();
  });

  it.each([
    ["light", light],
    ["dark", dark],
  ] as const)(
    "T-MOB-S1213 is the site's phone card: paper, tape and the app's accent (%s)",
    async (scheme, palette) => {
      theme = scheme;
      await openHoje(newcomer);
      const card = screen.getByTestId("onboarding");
      expect(flat(card)).toEqual({
        marginTop: 24,
        transform: [{ rotate: "-0.3deg" }],
      });
      expect(
        flat(within(card).getAllByTestId("raised-face")[0]!),
      ).toMatchObject({
        alignItems: "flex-start",
        paddingTop: 20,
        paddingHorizontal: 18,
        paddingBottom: 16,
        backgroundColor: palette.paperCard,
        borderWidth: 1,
        borderColor: palette.line,
      });
      expect(
        flat(within(card).getAllByTestId("raised-shadow")[0]!),
      ).toMatchObject({
        top: 3,
        left: 3,
        backgroundColor: alpha(palette.accentApp, 0.25),
      });
      expect(flat(within(card).getByTestId("tape"))).toEqual({
        position: "absolute",
        top: -9,
        left: 26,
        width: 54,
        height: 18,
        borderRadius: 2,
        backgroundColor: alpha(palette.accentApp, 0.32),
        transform: [{ rotate: "-4deg" }],
      });
      const { invitation, lead, rollover, noAccount, dismiss } = onboarding;
      expect(flat(within(card).getByText(invitation)).fontFamily).toBe(
        "Fraunces-550i-20",
      );
      expect(flat(within(card).getByText(lead)).marginTop).toBe(8);
      expect(
        inks().filter(([text]) =>
          [invitation, lead, rollover, noAccount, dismiss].includes(
            text as never,
          ),
        ),
      ).toEqual([
        [invitation, palette.ink, 20],
        [lead, palette.ink2, 14],
        [rollover, palette.ink2, 14],
        [noAccount, palette.ink2, 14],
        [dismiss, palette.ink, 14],
      ]);
    },
  );
});

describe("the foot of the page", () => {
  it("T-MOB-S1176 has the two doors, the sign-off and an empty ad seat", async () => {
    await openHoje({ "/day": answers(aDay(TODAY)) });
    const door = screen.getByLabelText("Modo livre");
    await fireEvent.press(door);
    expect(router.push).toHaveBeenLastCalledWith("/modo-livre");
    await fireEvent.press(screen.getByRole("link", { name: "Arquivo" }));
    expect(router.push).toHaveBeenLastCalledWith("/arquivo");
    // The strip, the cards, the two doors and the two legal pages at the foot.
    expect(screen.getAllByRole("link")).toHaveLength(DAY_GAMES.length + 5);
    const sheets = screen.getByTestId("free-play-mark", hidden).children;
    expect(
      sheets.map((sheet) => flat(sheet as typeof door).backgroundColor),
    ).toEqual([light.accentTermo, light.accentQueens, light.accentSudoku]);
    const signOff = screen.getByText(messages.brand.signOff);
    expect(flat(signOff)).toMatchObject({
      fontFamily: "Fraunces-400i-13",
      color: light.ink2,
    });
    expect(
      signOff.parent!.queryAll(({ type }) => type === "RNSVGSvgView"),
    ).toHaveLength(1);

    const seat = screen.getByTestId("ad-seat", hidden);
    expect(seat.props["aria-hidden"]).toBe(true);
    expect(seat.children).toEqual([]);
    expect(flat(seat)).toEqual({
      minHeight: 64,
      marginTop: "auto",
      marginBottom: 20,
    });
  });

  it("T-MOB-S1393 sets the doors side by side, equal in height, each leaning its way", async () => {
    await openHoje({ "/day": answers(aDay(TODAY)) });
    expect(flat(screen.getByTestId("doors"))).toEqual({
      flexDirection: "row",
      gap: 14,
      marginTop: 32,
    });
    const doors = ["Modo livre", "Arquivo"].map((name) =>
      screen.getByRole("link", { name }),
    );
    expect(doors.map((door) => flat(door))).toEqual(
      [-0.6, 0.5].map((tilt) => ({
        flex: 1,
        transform: [{ rotate: `${tilt}deg` }],
      })),
    );
    for (const door of doors) {
      expect(flat(within(door).getByTestId("raised-face"))).toMatchObject({
        flexGrow: 1,
        minHeight: 168,
      });
    }
    const days = screen.getAllByTestId("archive-mark-day", hidden);
    expect(days).toHaveLength(21);
    expect(
      days.flatMap((day, at) =>
        flat(day).backgroundColor === light.ink ? [at] : [],
      ),
    ).toEqual([19]);
  });

  it("T-MOB-S1176a opens the dev screens from the wordmark, with the flag alone", async () => {
    await openHoje({ "/day": answers(aDay(TODAY)) });
    await fireEvent(screen.getByTestId("wordmark"), "longPress");
    expect(router.push).not.toHaveBeenCalled();
    await screen.unmount();

    mockFlags.devScreens = true;
    await openHoje({ "/day": answers(aDay(TODAY)) });
    await fireEvent(screen.getByTestId("wordmark"), "longPress");
    expect(router.push).toHaveBeenLastCalledWith("/telas");
  });

  it("T-MOB-S1240 a press on the page lives through the day's answer", async () => {
    mockFlags.devScreens = true;
    const day = held();
    await openHoje({ "/day": day.route });
    await fireEvent(screen.getByTestId("wordmark"), "responderGrant", {
      persist: () => undefined,
      nativeEvent: { timestamp: 0, touches: [], changedTouches: [] },
      currentTarget: { measure: () => undefined },
    });
    day.resolve(reply(200, aDay(TODAY)));
    await wait();
    expect(screen.getByText("0 de 7 concluídos")).toBeOnTheScreen();
    expect(router.push).not.toHaveBeenCalled();
    await wait(3_000);
    expect(router.push).toHaveBeenLastCalledWith("/telas");
  });
});

it("T-MOB-S1169a a game finished on this phone counts before the server hears of it", async () => {
  await openHoje({ "/day": answers(aDay(TODAY)) }, aDay(TODAY), (app) => {
    app.writePlayRecord({ ...finishedGame, date: TODAY, elapsedMs: 61_000 });
  });
  expect(doneRows()).toEqual(["done-binairo"]);
  expect(screen.getByText("01:01")).toBeOnTheScreen();
  expect(screen.getByText("1 de 7 concluídos")).toBeOnTheScreen();
});
