import type {
  DailyPuzzleResponse,
  Game,
  TermoGuessRequest,
} from "@miolos/core";
import { generateBinairo } from "@miolos/games/binairo";
import { deriveBoardStatus, evaluateGuess } from "@miolos/games/termo";
import { LEVEL_WEEKDAYS } from "@miolos/play/free-play/catalog";
import { messages } from "@miolos/play/i18n";
import { DAY_GAMES } from "@miolos/play/play/day-games";
import { act, fireEvent, screen, within } from "@testing-library/react-native";
import { router, useLocalSearchParams } from "expo-router";
import Storage from "expo-sqlite/kv-store";
import type { ComponentType } from "react";
import type * as ReactNative from "react-native";

import { copy } from "../src/copy";
import { aDay, NOON_TODAY } from "./a-day";
import { held, never, noAnswer, reply, type Route } from "./api";
import { BOARDS, mines, picture } from "./daily-boards";
import { cell, measure, record, write } from "./open-daily";
import { answers, hidden, open, wait } from "./open-screen";

jest.mock("expo-router", () => ({
  router: { dismissTo: jest.fn(), push: jest.fn() },
  useIsFocused: jest.fn(() => true),
  useLocalSearchParams: jest.fn(),
}));

jest.setTimeout(60_000);

const DATE = "2026-12-20";
const LONG = "20 de dezembro de 2026";
const MONTH = "dezembro de 2026";
const { archive } = messages;
const { result } = archive;

const load = (path: string) =>
  jest.requireActual<{ default: ComponentType }>(path).default;

const PAGES: Record<Game, string> = {
  termo: "../src/app/arquivo/[data]/termo",
  binairo: "../src/app/arquivo/[data]/binairo",
  sudoku: "../src/app/arquivo/[data]/sudoku",
  nonogram: "../src/app/arquivo/[data]/nonogram",
  queens: "../src/app/arquivo/[data]/rainhas",
  crossword: "../src/app/arquivo/[data]/cruzadinha",
  minesweeper: "../src/app/arquivo/[data]/campo-minado",
};

const ANSWER = "órfão";
const MISSES = ["raios", "sutil", "longe", "fundo", "cinza", "imune"];

const judge: Route = ({ body }) => {
  const { guesses } = body as TermoGuessRequest;
  const tiles = guesses.map((guess) => evaluateGuess(guess, ANSWER));
  const status = deriveBoardStatus(tiles);
  return reply(200, {
    game: "termo",
    date: DATE,
    tiles,
    status,
    ...(status === "playing" ? {} : { answer: ANSWER }),
  });
};

async function guess(...words: readonly string[]) {
  for (const word of words) {
    for (const id of [...word, "enter"]) {
      await fireEvent(screen.getByTestId(`key-${id}`), "accessibilityTap");
    }
    await wait();
  }
}

const binairo = generateBinairo({ seed: 491, weekday: LEVEL_WEEKDAYS.medio });
const holes = binairo.givens
  .flatMap((given, i) => (given === null ? [i] : []))
  .slice(0, 2);
const fill = (at: number) => write(at, String(binairo.solution[at]));

interface Board {
  readonly puzzle: DailyPuzzleResponse;
  readonly first: () => Promise<unknown>;
  readonly last: () => Promise<unknown>;
}

const GAMES: Record<Game, Board> = {
  ...BOARDS,
  termo: {
    puzzle: { game: "termo", date: DATE },
    first: () => guess(MISSES[0]!),
    last: () => guess("orfao"),
  },
  binairo: {
    puzzle: {
      game: "binairo",
      date: DATE,
      size: 8,
      givens: binairo.solution.map((value, i) =>
        holes.includes(i) ? null : value,
      ),
    },
    first: () => fill(holes[0]!),
    last: () => fill(holes[1]!),
  },
};

const pathOf = (game: Game) => `/archive/${game}?date=${DATE}`;

async function openArchived(
  game: Game,
  routes: Record<string, Route> = {},
  { date = DATE, puzzle = GAMES[game].puzzle } = {},
) {
  jest.mocked(useLocalSearchParams).mockReturnValue({ data: date });
  const screenOf = await open({
    page: () => load(PAGES[game]),
    // The device's last day is the archived one, and it says every game is done.
    stored: aDay(
      DATE,
      Object.fromEntries(
        DAY_GAMES.map((name) => [name, { status: "completed" }]),
      ),
    ),
    routes: {
      [`/archive/${game}?date=${date}`]: answers({ ...puzzle, date: DATE }),
      "/completions": record,
      "/termo/guess": judge,
      "/telemetry": () => reply(200, {}),
      "/hints": answers({ freeHintsPerPuzzle: 3 }),
      ...routes,
    },
  });
  if (screen.queryByTestId("board-well") !== null) {
    await measure();
  }
  return screenOf;
}

const asked = ({ api }: Awaited<ReturnType<typeof openArchived>>) =>
  api.sent
    .map(({ path }) => path)
    .filter((path) => /^\/(day|stats|streak|daily)\b/.test(path));

const dailySlots = () =>
  Array.from({ length: Storage.getLengthSync() }, (_, i) =>
    Storage.getKeyByIndexSync(i),
  ).filter((key) => key?.startsWith("miolos:daily"));

const late = () => screen.getByTestId("late-result");
const header = (name: string) => screen.getByRole("header", { name });
const link = (name: string) => screen.getByRole("link", { name });
const follow = async (name: string) => {
  await fireEvent.press(link(name));
  return jest.mocked(router.dismissTo).mock.lastCall?.[0];
};
const toDay = archive.backToDayAria(LONG);

beforeEach(() => {
  jest.useFakeTimers({ now: NOON_TODAY });
  jest.clearAllMocks();
});

afterEach(() => {
  jest.useRealTimers();
});

describe.each(DAY_GAMES)("the archived %s", (game) => {
  const { first, last } = GAMES[game];

  it("T-MOB-S1340 waits under the note, with the way back to its day", async () => {
    const answer = held();
    const daily = await openArchived(game, { [pathOf(game)]: answer.route });
    const waiting = () => {
      expect(screen.getByText(archive.play.note)).toBeOnTheScreen();
      // The long back label takes the kicker's place in the top row.
      expect(
        within(link(toDay).parent!).queryByText(messages.games[game].kicker),
      ).toBeNull();
      expect(link(toDay)).toHaveTextContent(archive.backToDay(LONG));
    };
    expect(screen.getByText(copy.daily.loading)).toBeOnTheScreen();
    waiting();

    answer.resolve(reply(200, { ...GAMES[game].puzzle, date: DATE }));
    await wait();
    await measure();
    expect(screen.queryByText(copy.daily.loading, hidden)).toBeNull();
    waiting();
    expect(await follow(toDay)).toBe(`/arquivo/${DATE}`);
    expect(asked(daily)).toEqual([]);
  });

  it("T-MOB-S1519 starts over when the account is deleted under it", async () => {
    await openArchived(game, { "/account/delete": answers({ deleted: true }) });
    await first();
    await last();
    await wait(6_000);
    expect(late()).toBeOnTheScreen();

    const { deleteAccountHere } = jest.requireActual<
      typeof import("../src/account/end-account")
    >("../src/account/end-account");
    await act(async () => {
      await deleteAccountHere();
      await jest.advanceTimersByTimeAsync(0);
    });
    await wait();
    expect(screen.queryByTestId("late-result")).toBeNull();
    await measure();
    await first();
    expect(screen.queryByTestId("late-result")).toBeNull();
  });

  it("T-MOB-S1341 plays to the late result, and was already done on the way back", async () => {
    const sync = held();
    const daily = await openArchived(game, { "/completions": sync.route });
    expect(
      screen.queryByText(messages.conclusion.remote.completedBody),
    ).toBeNull();
    await first();
    expect(asked(daily)).toEqual([]);
    expect(daily.api.to(pathOf(game))).toHaveLength(1);
    expect(daily.api.to(pathOf(game))[0]!.headers).not.toHaveProperty(
      "Authorization",
    );
    await last();
    await wait(6_000);

    expect(header(result.wonTitle)).toBeOnTheScreen();
    expect(daily.said()).toContain(result.wonTitle);
    expect(screen.getByText(result.pending)).toBeOnTheScreen();
    expect(screen.getByTestId("stamp-flourish-won", hidden)).toBeOnTheScreen();
    expect(screen.getByText("20", hidden)).toBeOnTheScreen();
    expect(screen.getByText(MONTH, hidden)).toBeOnTheScreen();
    const [sent] = daily.api.to("/completions");
    expect(sent!.body).toMatchObject({ game, date: DATE });

    sync.resolve(record(sent!));
    await wait(2_000);
    expect(screen.getByText(result.late)).toBeOnTheScreen();
    expect(screen.queryByTestId("streak-card")).toBeNull();
    expect(asked(daily).filter((path) => path === "/stats")).toEqual([]);
    expect(dailySlots()).toEqual([]);
    expect(await follow(toDay)).toBe(`/arquivo/${DATE}`);
    expect(await follow(archive.backToMonthAria(MONTH))).toBe("/arquivo");

    await daily.close();
    const again = await daily.reopen();
    await wait();
    expect(late()).toBeOnTheScreen();
    expect(screen.getByText(result.already)).toBeOnTheScreen();
    expect(screen.queryByTestId(/^stamp-flourish/, hidden)).toBeNull();
    expect(again.said()).not.toContain(result.wonTitle);
  });
});

describe("an archived game that is full and wrong", () => {
  it("T-MOB-S1661b says so, once, until the next edit", async () => {
    const text = messages.play.fullButWrong;
    const { said } = await openArchived("binairo");
    await fill(holes[0]!);
    await write(holes[1]!, String(1 - binairo.solution[holes[1]!]!));
    await wait(1_000);
    expect(screen.getByText(text)).toBeOnTheScreen();
    expect(said().filter((line) => line === text)).toHaveLength(1);
    await write(holes[1]!, "erase");
    expect(screen.queryByText(text)).toBeNull();
  });
});

describe("an archived game that is lost", () => {
  it("T-MOB-S1342 shows the word of an archived Termo", async () => {
    await openArchived("termo");
    await guess(...MISSES);
    await wait(6_000);

    expect(header(result.lostTitle)).toBeOnTheScreen();
    expect(screen.getByText(result.wordLead)).toBeOnTheScreen();
    expect(screen.getByText(ANSWER)).toBeOnTheScreen();
  });

  it("T-MOB-S1343 ends an archived Campo Minado on a mine", async () => {
    const daily = await openArchived("minesweeper", {}, { puzzle: mines });
    await fireEvent(cell(148), "accessibilityTap");
    await wait(3_000);

    expect(header(result.lostTitle)).toBeOnTheScreen();
    expect(screen.getByTestId("stamp-flourish-lost", hidden)).toBeOnTheScreen();
    expect(daily.api.to("/completions")[0]!.body).toMatchObject({
      date: DATE,
      hit: 148,
    });
  });
});

describe("an archived address that changes in place", () => {
  it("T-MOB-S1349 deals the other day's puzzle", async () => {
    const other = "2026-12-19";
    const { api, redraw } = await openArchived("binairo");
    const path = `/archive/binairo?date=${other}`;
    api.routes[path] = answers({ ...GAMES.binairo.puzzle, date: other });
    jest.mocked(useLocalSearchParams).mockReturnValue({ data: other });
    await redraw();
    await wait();

    expect(api.to(path)).toHaveLength(1);
    expect(link(archive.backToDayAria("19 de dezembro de 2026"))).toBeTruthy();
  });
});

describe("the share of a late result", () => {
  it("T-MOB-S1353 is the site's text, with the archive's own address", async () => {
    await openArchived("binairo");
    await GAMES.binairo.first();
    await GAMES.binairo.last();
    await wait(6_000);
    const sheet = jest
      .spyOn(
        jest.requireActual<typeof ReactNative>("react-native").Share,
        "share",
      )
      .mockResolvedValue({ action: "sharedAction", activityType: undefined });
    await fireEvent.press(
      screen.getByRole("button", { name: messages.share.label }),
    );
    expect(sheet).toHaveBeenCalledTimes(1);
    const [content] = sheet.mock.calls[0]!;
    expect(Object.keys(content)).toEqual(["message"]);
    expect(content.message).toMatch(
      /^Miolos · Binairo · 20 dez\n00:0\d\n\nhttps:\/\/miolos\.app\/arquivo\/2026-12-20\/binairo$/,
    );
  });
});

describe("a late result this phone could not keep", () => {
  it("T-MOB-S1350 says so, though the result was sent, and shows Termo's word at once", async () => {
    const { api } = await openArchived("termo");
    await guess(...MISSES.slice(0, 5));
    // The app was loaded after a module reset, so its disk is another object.
    const refused = jest
      .spyOn(
        jest.requireMock<{ default: typeof Storage }>("expo-sqlite/kv-store")
          .default,
        "setItemSync",
      )
      .mockImplementation(() => {
        throw new Error("full");
      });
    await guess(MISSES[5]!);

    expect(screen.getByText(ANSWER)).toBeOnTheScreen();
    expect(screen.queryByText(result.late)).toBeNull();
    await wait(6_000);
    expect(refused).toHaveBeenCalled();
    expect(api.to("/completions")).toHaveLength(1);
    expect(screen.getByText(result.notStored)).toBeOnTheScreen();
    expect(screen.queryByText(messages.share.label)).toBeNull();
    refused.mockRestore();
  });
});

describe("an archived puzzle that cannot be read", () => {
  it.each([
    ["no answer", noAnswer, copy.offline.title, copy.archive.offline],
    [
      "an error",
      () => reply(500, {}),
      copy.serverFault.title,
      copy.archive.serverFault,
    ],
  ])(
    "T-MOB-S1344 says so on %s, and reads again when asked",
    async (_, route, title, body) => {
      // The mint behind the hint count would otherwise say the network is up.
      const daily = await openArchived("binairo", {
        [pathOf("binairo")]: route,
        "/session/native": never,
      });
      expect(header(title)).toBeOnTheScreen();
      expect(screen.getByText(body)).toBeOnTheScreen();
      expect(link(toDay)).toBeOnTheScreen();

      daily.api.routes[pathOf("binairo")] = answers({
        ...GAMES.binairo.puzzle,
        date: DATE,
      });
      await fireEvent.press(
        screen.getByRole("button", { name: messages.freePlay.error.retry }),
      );
      await wait();
      expect(screen.getByTestId("board-well")).toBeOnTheScreen();
    },
  );

  it("T-MOB-S1345 reads again by itself when the network returns", async () => {
    const daily = await openArchived("binairo", {
      [pathOf("binairo")]: noAnswer,
      "/session/native": never,
    });
    daily.api.routes[pathOf("binairo")] = answers({
      ...GAMES.binairo.puzzle,
      date: DATE,
    });
    await wait(5_000);
    expect(screen.getByTestId("board-well")).toBeOnTheScreen();
  });

  it.each([404, 400])(
    "T-MOB-S1346 says it is gone on a %s, and points to the calendar",
    async (status) => {
      await openArchived("sudoku", {
        [pathOf("sudoku")]: () => reply(status, {}),
      });
      expect(header(copy.archive.missing.title)).toBeOnTheScreen();
      expect(screen.getByText(copy.archive.missing.body)).toBeOnTheScreen();
      expect(
        screen.queryByRole("button", { name: messages.freePlay.error.retry }),
      ).toBeNull();
      expect(await follow(archive.backToIndexAria)).toBe("/arquivo");
      expect(await follow(toDay)).toBe(`/arquivo/${DATE}`);
    },
  );

  it("T-MOB-S1347 asks nothing for a date that is none", async () => {
    const daily = await openArchived("sudoku", {}, { date: "ontem" });
    expect(header(copy.archive.missing.title)).toBeOnTheScreen();
    expect(
      daily.api.sent.filter(({ path }) => path.startsWith("/archive")),
    ).toEqual([]);
    expect(
      screen.getAllByRole("link", { name: archive.backToIndexAria }),
    ).toHaveLength(2);
  });

  it("T-MOB-S1348 gives the archive's own card for a puzzle with no solution", async () => {
    await openArchived(
      "nonogram",
      {},
      { puzzle: picture([[5], [], [], [], []], [[], [], [], [], []]) },
    );
    expect(header(copy.archive.missing.title)).toBeOnTheScreen();
  });
});
