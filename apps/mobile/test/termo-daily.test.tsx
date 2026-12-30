import type { DailyTermoResponse, TermoGuessRequest } from "@miolos/core";
import { deriveBoardStatus, evaluateGuess } from "@miolos/games/termo";
import { messages } from "@miolos/play/i18n";
import { dark, light } from "@miolos/ui/tokens";
import { act, fireEvent, screen, within } from "@testing-library/react-native";
import { router } from "expo-router";
import Storage from "expo-sqlite/kv-store";

import { copy } from "../src/copy";
import { aDay, NOON_TODAY, TODAY } from "./a-day";
import { statsOf } from "./a-stats";
import { held, never, noAnswer, reply, type Route } from "./api";
import { changeAppState } from "./app-state";
import { measure, openDaily } from "./open-daily";
import { answers, felt, flat, hidden, wait } from "./open-screen";
import { finishedGame } from "./finished-game";
import { press } from "./sudoku-helpers";

jest.setTimeout(60_000);

const { play, dayWord, outcome } = messages.games.termo;
const ANSWER = "órfão";
const MISSES = ["raios", "sutil", "longe", "fundo", "cinza", "imune"];
const puzzle: DailyTermoResponse = { game: "termo", date: TODAY };

const judge: Route = ({ body }) => {
  const { guesses } = body as TermoGuessRequest;
  const tiles = guesses.map((guess) => evaluateGuess(guess, ANSWER));
  const status = deriveBoardStatus(tiles);
  return reply(200, {
    game: "termo",
    date: TODAY,
    tiles,
    status,
    ...(status === "playing" ? {} : { answer: ANSWER }),
  });
};

const open = async (
  routes: Record<string, Route> = {},
  options?: Parameters<typeof openDaily>[2],
) => {
  const daily = await openDaily(
    puzzle,
    { "/termo/guess": judge, "/telemetry": () => reply(200, {}), ...routes },
    options,
  );
  if (screen.queryByTestId("board-well") !== null) {
    await measure();
  }
  return {
    ...daily,
    asked: () =>
      daily.api
        .to("/termo/guess")
        .map(({ body }) => (body as TermoGuessRequest).guesses.join()),
  };
};

const key = (id: string) =>
  fireEvent(screen.getByTestId(`key-${id}`), "accessibilityTap");
async function guess(...words: readonly string[]) {
  for (const word of words) {
    for (const id of [...word, "enter"]) {
      await key(id);
    }
    await wait();
  }
}
const row = (at: number) =>
  screen.getByTestId(`row-0-${at}`).props.accessibilityLabel as string;
const tile = (at: number, slot: number) =>
  flat(screen.getByTestId(`tile-0-${at}-${slot}`, hidden));
const judged = (at: number, word: string) =>
  play.rowAria(at + 1, 6, word, evaluateGuess(word, ANSWER));
const again = () => screen.queryByRole("button", { name: play.retry });
const notice = () => within(screen.getByTestId("notice"));

const cutOff = { "/termo/guess": noAnswer, "/app/status": noAnswer };
const reached = {
  "/termo/guess": judge,
  "/app/status": () => reply(200, { updateRequired: false }),
};

beforeEach(() => {
  jest.useFakeTimers({ now: NOON_TODAY });
  jest.clearAllMocks();
});

afterEach(() => {
  jest.useRealTimers();
});

describe("a word that cannot be judged", () => {
  it.each([
    ["light", light],
    ["dark", dark],
  ] as const)(
    "T-MOB-S1230 waits on its row under a line that says why, with a button (%s)",
    async (theme, palette) => {
      const { api, asked, said } = await open(cutOff, { theme });
      await guess("raios");
      expect(row(0)).toBe(play.rowHeldAria(1, 6, "raios"));
      expect(tile(0, 0)).toMatchObject({
        borderStyle: "dashed",
        borderColor: palette.ink2,
        backgroundColor: palette.paperDesk,
      });
      expect(flat(notice().getByText(play.offline)).color).toBe(palette.ink2);
      expect(said().at(-1)).toBe(play.offline);
      expect(felt).not.toHaveBeenCalledWith("wrong");
      expect(screen.getByText("0 de 6")).toBeOnTheScreen();
      expect(flat(notice().getByText(play.retry))).toMatchObject({
        color: palette.ink,
        fontFamily: "InstrumentSans-600",
        textDecorationLine: "underline",
      });
      expect(again()).toHaveProp("hitSlop", 12);

      await key("a");
      await key("enter");
      expect(row(0)).toBe(play.rowHeldAria(1, 6, "raios"));
      expect(asked()).toEqual(["raios"]);

      api.routes["/termo/guess"] = judge;
      await fireEvent.press(again()!);
      await wait();
      expect(asked()).toEqual(["raios", "raios"]);
      expect(row(0)).toBe(judged(0, "raios"));
      expect(again()).toBeNull();
      expect(notice().queryByText(/./)).toBeNull();
      expect(screen.getByText("1 de 6")).toBeOnTheScreen();
    },
  );

  it("T-MOB-S1231 goes by itself when the network returns, once", async () => {
    const { api, asked } = await open();
    Object.assign(api.routes, cutOff);
    await guess("raios");
    expect(again()).toBeOnTheScreen();
    Object.assign(api.routes, reached);
    await wait(5_000);
    expect(row(0)).toBe(judged(0, "raios"));
    expect(again()).toBeNull();
    await wait(60_000);
    expect(asked()).toEqual(["raios", "raios"]);
  });

  it("T-MOB-S1232 goes once when the app comes back to the front with the network", async () => {
    const { api, asked } = await open(cutOff);
    await guess("raios");
    await act(() => {
      changeAppState("background");
    });
    await wait(5_000);
    expect(asked()).toEqual(["raios"]);
    Object.assign(api.routes, reached);
    await act(() => {
      changeAppState("active");
    });
    await wait(60_000);
    expect(asked()).toEqual(["raios", "raios"]);
    expect(row(0)).toBe(judged(0, "raios"));
  });

  it("T-MOB-S1232a says it was not the connection after a server fault, and goes again on return", async () => {
    const { api, asked } = await open({
      "/termo/guess": () => reply(500, {}),
    });
    await guess("raios");
    expect(notice().getByText(play.failed)).toBeOnTheScreen();
    expect(again()).toBeOnTheScreen();
    await wait(30_000);
    expect(asked()).toEqual(["raios"]);

    api.routes["/termo/guess"] = judge;
    await act(() => {
      changeAppState("inactive");
    });
    expect(asked()).toEqual(["raios"]);
    await act(() => {
      changeAppState("active");
    });
    await wait();
    expect(asked()).toEqual(["raios", "raios"]);
    expect(row(0)).toBe(judged(0, "raios"));
  });

  it("T-MOB-S1235a is judged on its own day when midnight passes over it", async () => {
    const { api, asked, refreshDay } = await open(cutOff);
    await guess("raios");
    await refreshDay(aDay("2026-12-26"));
    expect(
      screen.getByRole("link", { name: copy.daily.openToday }),
    ).toBeOnTheScreen();
    expect(row(0)).toBe(play.rowHeldAria(1, 6, "raios"));

    const sent = asked().length;
    Object.assign(api.routes, reached);
    await fireEvent.press(again()!);
    await wait();
    expect(asked().slice(sent)).toEqual(["raios"]);
    expect(api.to("/termo/guess").at(-1)!.body).toMatchObject({ date: TODAY });
    expect(row(0)).toBe(judged(0, "raios"));
  });

  it("T-MOB-S1645 says once that the day has passed, also when the ending opens", async () => {
    const { said, refreshDay } = await open();
    await guess("raios");
    await refreshDay(aDay("2026-12-26"));
    await guess(...MISSES.slice(1));
    await wait(10_000);
    expect(
      screen.getByRole("link", { name: messages.conclusion.backAria }),
    ).toBeOnTheScreen();
    expect(notice().getByText(copy.daily.pastDay(TODAY))).toBeOnTheScreen();
    expect(
      said().filter((text) => text === copy.daily.pastDay(TODAY)),
    ).toHaveLength(1);
  });

  it("T-MOB-S1235 waits below the saved words when the app reopens with no network", async () => {
    const { api, close, reopen, asked } = await open();
    await guess("raios", "sutil");
    await close();
    expect(JSON.parse(Storage.getItemSync("miolos:daily:termo")!)).toEqual(
      puzzle,
    );

    Object.assign(api.routes, cutOff, {
      "/day": noAnswer,
      "/daily/termo": noAnswer,
    });
    await reopen();
    await measure();
    expect([row(0), row(1)]).toEqual([judged(0, "raios"), judged(1, "sutil")]);
    expect(screen.getByText("2 de 6")).toBeOnTheScreen();
    await guess("longe");
    expect(row(2)).toBe(play.rowHeldAria(3, 6, "longe"));

    Object.assign(api.routes, reached);
    await wait(15_000);
    expect(asked().at(-1)).toBe("raios,sutil,longe");
    expect(row(2)).toBe(judged(2, "longe"));
  });
});

describe("the end of the day's word", () => {
  it.each([
    ["light", light],
    ["dark", dark],
  ] as const)(
    "T-MOB-S1233 six misses show the word the server sends, in the site's words (%s)",
    async (theme, palette) => {
      const lost = await open({}, { theme });
      await guess(...MISSES.slice(0, 5));
      expect(screen.queryByText(ANSWER, hidden)).toBeNull();
      felt.mockClear();
      await guess(MISSES[5]!);
      await wait(1_000);

      expect(felt).toHaveBeenLastCalledWith("wrong");
      expect(lost.said()).toContain(outcome.lostAria(6));
      const stamp = within(screen.getByLabelText(outcome.lostAria(6)));
      expect(flat(stamp.getByText("X/6")).color).toBe(palette.ink2);
      expect(flat(screen.getByText(dayWord.lost(6))).color).toBe(palette.ink2);
      expect(flat(screen.getByText(dayWord.lead)).color).toBe(palette.ink2);
      expect(flat(screen.getByText(ANSWER))).toMatchObject({
        color: palette.ink,
        fontSize: 24,
      });
      expect(
        screen.getByTestId("stamp-flourish-lost", hidden),
      ).toBeOnTheScreen();
      expect(lost.api.to("/completions").map(({ body }) => body)).toEqual([
        {
          game: "termo",
          date: TODAY,
          guesses: MISSES,
          elapsedMs: 0,
          hintsUsed: 0,
        },
      ]);
      await fireEvent.press(
        screen.getByRole("link", { name: messages.conclusion.backAria }),
      );
      expect(router.dismissTo).toHaveBeenLastCalledWith("/");
      await lost.close();
      felt.mockClear();

      const back = await lost.reopen();
      expect(screen.getByText(ANSWER)).toBeOnTheScreen();
      expect(screen.getByText("X/6")).toBeOnTheScreen();
      expect(screen.queryByTestId(/^stamp-flourish/, hidden)).toBeNull();
      expect(back.said()).not.toContain(outcome.lostAria(6));
      expect(felt).not.toHaveBeenCalled();
    },
  );

  it("T-MOB-S1234 a win glows once its tiles have turned, then counts the tries", async () => {
    const { api, said, refreshDay } = await open();
    await guess("raios", "orfao");
    expect(felt).toHaveBeenLastCalledWith("won");
    expect(tile(1, 0).animationName).toBeDefined();
    const { animationDelay } = tile(1, 0) as { animationDelay: number };
    expect(animationDelay).toBeGreaterThanOrEqual(390);
    await wait(1_500);
    expect(screen.queryByText("Concluído")).toBeNull();
    await wait(3_000);

    const words = outcome.wonAria(2, 6);
    expect(said()).toContain(words);
    const stamp = within(screen.getByLabelText(words));
    expect(stamp.getByText("Concluído")).toBeOnTheScreen();
    expect(stamp.getByText("2/6")).toBeOnTheScreen();
    expect(screen.getByText(dayWord.won(2, 6))).toBeOnTheScreen();
    expect(screen.getByText(ANSWER)).toBeOnTheScreen();
    expect(screen.queryByText(/sem dicas/)).toBeNull();
    expect(screen.getByLabelText("sequência de 3 dias")).toBeOnTheScreen();
    expect(api.to("/completions")[0]!.body).toMatchObject({
      guesses: ["raios", "orfao"],
    });
    await refreshDay(aDay(TODAY, { termo: { status: "completed" } }));
    expect(api.to("/stats")).toHaveLength(1);
  });

  it("T-MOB-S1234a a day the server has dropped says so", async () => {
    await open({ "/termo/guess": () => reply(404, {}) });
    await guess("raios");
    expect(
      screen.getByRole("header", { name: play.unavailable.title }),
    ).toBeOnTheScreen();
  });

  it.each([
    [
      { status: "completed" },
      messages.conclusion.remote.completedBody,
      "3/6",
      outcome.wonAria(3, 6),
    ],
    [
      { status: "played" },
      messages.conclusion.remote.playedBody,
      "X/6",
      outcome.lostAria(6),
    ],
  ] as const)(
    "T-MOB-S1237 done elsewhere shows the server's tries and no word (%#)",
    async (claim, body, tries, aria) => {
      const { api, asked } = await open(
        {
          "/day": answers(aDay(TODAY, { termo: claim })),
          "/stats": answers(statsOf(3)),
        },
        {
          theme: "dark",
          // A game to send opens the session the telemetry waits for.
          before: (app) => void app.writePlayRecord(finishedGame),
        },
      );
      expect(screen.getByText(body)).toBeOnTheScreen();
      expect(
        within(screen.getByLabelText(aria)).getByText(tries),
      ).toBeOnTheScreen();
      expect(screen.queryByText(dayWord.lead)).toBeNull();
      expect(screen.queryByTestId("board-well")).toBeNull();
      expect(asked()).toEqual([]);
      expect(api.to("/session")).toHaveLength(1);
      expect(api.to("/telemetry")).toEqual([]);
    },
  );
});

describe("the board of the day", () => {
  it("T-MOB-S1238 waits on empty rows, and keeps open rules open when the puzzle lands", async () => {
    const answer = held();
    await open({ "/daily/termo": answer.route });
    expect(screen.getByText(copy.daily.loading)).toBeOnTheScreen();
    expect(screen.queryAllByTestId(/^row-/)).toEqual([]);
    expect(screen.getAllByTestId(/^row-/, hidden)).toHaveLength(6);
    expect(screen.queryByTestId("keyface-q")).toBeNull();
    expect(screen.queryByText(/ de 6$/, hidden)).toBeNull();
    expect(screen.getByText("Palavras")).toBeOnTheScreen();
    const { width } = flat(screen.getByTestId("board-card"));

    await press(messages.play.rulesAria);
    answer.resolve(reply(200, puzzle));
    await wait();
    await measure();
    expect(screen.queryByText(copy.daily.loading, hidden)).toBeNull();
    expect(screen.getByText(play.rules)).toBeOnTheScreen();
    await fireEvent.press(screen.getByTestId("rules-backdrop", hidden));
    expect(flat(screen.getByTestId("board-card")).width).toBe(width);
    expect(screen.getByText("0 de 6")).toBeOnTheScreen();
    expect(screen.queryByRole("timer")).toBeNull();
    await fireEvent.press(
      screen.getByRole("link", { name: messages.play.backAria }),
    );
    expect(router.dismissTo).toHaveBeenLastCalledWith("/");
  });

  it("T-MOB-S1239 reopens on the next row without a buzz, and forgets a word nobody judged", async () => {
    const { api, close, reopen } = await open();
    await guess("raios");
    api.routes["/termo/guess"] = never;
    await guess("sutil");
    expect(row(1)).toBe(play.rowHeldAria(2, 6, "sutil"));
    await close();
    felt.mockClear();
    await reopen();
    await measure();
    expect(row(0)).toBe(judged(0, "raios"));
    expect(screen.getByTestId("tile-0-1-0")).toHaveProp(
      "accessibilityLabel",
      `${play.rowActiveAria(2, 6)}, ${play.cellAria(1, 5, "")}`,
    );
    expect(felt).not.toHaveBeenCalled();
    await key("a");
    expect(felt.mock.calls).toEqual([["tick"]]);
  });

  it("T-MOB-S1239a refuses a word off the list on the phone, and one the server does not take", async () => {
    const { asked, api } = await open();
    await guess("xadre");
    expect(notice().getByText(play.notInList)).toBeOnTheScreen();
    expect(asked()).toEqual([]);
    expect(again()).toBeNull();

    for (let slot = 0; slot < 5; slot += 1) {
      await key("erase");
    }
    api.routes["/termo/guess"] = () => reply(422, { error: "invalid-guess" });
    await guess("raios");
    expect(asked()).toEqual(["raios"]);
    expect(notice().getByText(play.notInList)).toBeOnTheScreen();
    expect(felt).toHaveBeenLastCalledWith("wrong");
    expect(screen.getByTestId("tile-0-0-4")).toHaveProp(
      "accessibilityLabel",
      `${play.rowActiveAria(1, 6)}, ${play.cellAria(5, 5, "s")}`,
    );
  });
});
