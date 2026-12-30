import type { DailyBinairoResponse } from "@miolos/core";
import { generateBinairo } from "@miolos/games/binairo";
import { messages } from "@miolos/play/i18n";
import type { BinairoPlayRecord } from "@miolos/play/play/play-record";
import { dark, light } from "@miolos/ui/tokens";
import { act, fireEvent, screen, within } from "@testing-library/react-native";
import { router } from "expo-router";
import Storage from "expo-sqlite/kv-store";

import { accentTint } from "../src/theme";
import { aDay, NOON_TODAY, TODAY, YESTERDAY } from "./a-day";
import { never, noAnswer, reply, type Route } from "./api";
import { cell, measure, openDaily, record, write } from "./open-daily";
import { answers, felt, flat, hidden, wait } from "./open-screen";

jest.setTimeout(60_000);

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

const finished = (date: string): BinairoPlayRecord => ({
  v: 1,
  game: "binairo",
  date,
  entries: solution.map((v, i) => (i === first || i === second ? v : null)),
  grid: [...solution],
  elapsedMs: 252_000,
  hintsUsed: 1,
  concluded: true,
  pendingSync: false,
  syncOutcome: "recorded",
});

const openBinairo = (
  routes: Record<string, Route> = {},
  options?: Parameters<typeof openDaily>[2],
) => openDaily(puzzle(TODAY), routes, options);

async function finish() {
  await measure();
  await write(first, "1");
  await write(second, "1");
  await wait(3_000);
}
const back = () =>
  screen.getAllByRole("link", { name: "Voltar para Hoje" }).at(-1)!;

beforeEach(() => {
  jest.useFakeTimers({ now: NOON_TODAY });
  jest.clearAllMocks();
});

afterEach(() => {
  jest.useRealTimers();
});

it("T-MOB-S1661a a full wrong Binairo says so, once, until the next edit", async () => {
  const text = messages.play.fullButWrong;
  const { said } = await openBinairo();
  await measure();
  await write(first, "1");
  await write(second, "0");
  expect(screen.queryByText(text)).toBeNull();
  await wait(4_000);
  expect(screen.getByText(text)).toBeOnTheScreen();
  expect(said().filter((line) => line === text)).toHaveLength(1);
  await write(second, "erase");
  expect(screen.queryByText(text)).toBeNull();
});

describe("getting today's puzzle", () => {
  it("T-MOB-S1177 says it is looking, on an empty board with a way back", async () => {
    const { said } = await openBinairo({ "/daily/binairo": never });
    await measure();
    expect(screen.getByText("Buscando o puzzle…")).toBeOnTheScreen();
    expect(said()).toEqual(["Buscando o puzzle…"]);
    expect(screen.queryByTestId("cell-0")).toBeNull();
    expect(screen.getByTestId("board-card", hidden)).toBeOnTheScreen();
    await fireEvent.press(
      screen.getByRole("link", { name: messages.play.backAria }),
    );
    expect(router.dismissTo).toHaveBeenLastCalledWith("/");
  });

  it("T-MOB-S1177a plays the server's puzzle, with a clock and the server's hint count", async () => {
    await openBinairo({ "/hints": answers({ freeHintsPerPuzzle: 5 }) });
    await measure();
    expect(cell(first)).toBeOnTheScreen();
    expect(screen.getByText("62 de 64")).toBeOnTheScreen();
    expect(screen.getByRole("timer")).toHaveTextContent("00:00");
    await wait(2_000);
    expect(screen.getByRole("timer")).toHaveTextContent("00:02");
    expect(
      screen.getByLabelText(messages.play.hint.available(5)),
    ).toBeOnTheScreen();
    expect(
      screen.getByRole("link", { name: messages.play.backAria }),
    ).toBeOnTheScreen();
    expect(screen.queryByRole("radio")).toBeNull();
  });

  it("T-MOB-S1438 starts the puzzle over when the account is deleted under it", async () => {
    await openBinairo({ "/account/delete": answers({ deleted: true }) });
    await measure();
    await write(first, "1");
    await wait();
    expect(screen.getByText("63 de 64")).toBeOnTheScreen();

    const { deleteAccountHere } = jest.requireActual<
      typeof import("../src/account/end-account")
    >("../src/account/end-account");
    await act(async () => {
      await deleteAccountHere();
      await jest.advanceTimersByTimeAsync(0);
    });
    await wait();
    await measure();

    expect(screen.getByText("62 de 64")).toBeOnTheScreen();
    await write(second, "1");
    const stored = Storage.getItemSync(`miolos:play:binairo:${TODAY}`)!;
    expect(
      (JSON.parse(stored) as BinairoPlayRecord).entries.filter(
        (entry) => entry !== null,
      ),
    ).toHaveLength(1);
  });

  it("T-MOB-S1177b opens the puzzle this phone already has, with no request", async () => {
    const { reopen, close, api } = await openBinairo();
    await close();
    const asked = api.to("/daily/binairo").length;
    expect(asked).toBe(1);
    api.routes["/day"] = noAnswer;
    await reopen();
    await measure();
    expect(cell(first)).toBeOnTheScreen();
    expect(api.to("/daily/binairo")).toHaveLength(asked);
  });

  it.each([
    [noAnswer, "Cadê a internet?", messages.freePlay.offline],
    [
      () => reply(500, {}),
      "Deu ruim do nosso lado.",
      "Não deu para buscar os jogos de hoje. Tente de novo daqui a pouco.",
    ],
  ])(
    "T-MOB-S1178 says why there is no puzzle, and tries again (%#)",
    async (route, title, body) => {
      const { api, said } = await openBinairo({ "/daily/binairo": route });
      expect(screen.getByRole("header", { name: title })).toBeOnTheScreen();
      expect(screen.getByText(body)).toBeOnTheScreen();
      expect(said()).toEqual(["Buscando o puzzle…", title]);
      expect(
        screen.getByRole("link", { name: messages.play.backAria }),
      ).toBeOnTheScreen();

      api.routes["/daily/binairo"] = answers(puzzle(TODAY));
      await fireEvent.press(
        screen.getByRole("button", { name: "Tentar de novo" }),
      );
      await wait();
      await measure();
      expect(cell(first)).toBeOnTheScreen();
    },
  );

  it("T-MOB-S1178a asks for the day first when this phone knows none", async () => {
    const { api } = await openBinairo({ "/day": noAnswer });
    expect(
      screen.getByRole("header", { name: "Cadê a internet?" }),
    ).toBeOnTheScreen();
    expect(api.to("/daily/binairo")).toHaveLength(0);

    api.routes["/day"] = answers(aDay(TODAY));
    await fireEvent.press(
      screen.getByRole("button", { name: "Tentar de novo" }),
    );
    await wait();
    await measure();
    expect(cell(first)).toBeOnTheScreen();
  });

  it("T-MOB-S1178b drops yesterday's answer when the day turns, and asks again", async () => {
    jest.setSystemTime(new Date("2026-12-24T15:00:00Z"));
    const { api, refreshDay } = await openBinairo({
      "/day": answers(aDay(YESTERDAY)),
      "/daily/binairo": () => reply(404, {}),
    });
    expect(screen.getByTestId("message-card")).toBeOnTheScreen();

    api.routes["/daily/binairo"] = answers(puzzle(TODAY));
    await refreshDay(aDay(TODAY));
    await measure();
    expect(cell(first)).toBeOnTheScreen();
    expect(screen.queryByTestId("notice")).toBeNull();
  });

  it("T-MOB-S1179 says a missing puzzle has not come yet, and leads home", async () => {
    const { said } = await openBinairo({
      "/daily/binairo": () => reply(404, {}),
    });
    const { title, body, cta } = messages.games.binairo.play.unavailable;
    expect(screen.getByRole("header", { name: title })).toBeOnTheScreen();
    expect(screen.getByText(body)).toBeOnTheScreen();
    expect(said().at(-1)).toBe(title);
    await fireEvent.press(
      within(screen.getByTestId("message-card")).getByRole("link", {
        name: cta,
      }),
    );
    expect(router.dismissTo).toHaveBeenLastCalledWith("/");
  });
});

describe("a day that is over", () => {
  it("T-MOB-S1180 keeps yesterday's board on the table, says so, and opens today's", async () => {
    jest.setSystemTime(new Date("2026-12-24T15:00:00Z"));
    const { api, refreshDay, said } = await openBinairo({
      "/day": answers(aDay(YESTERDAY)),
      "/daily/binairo": answers(puzzle(YESTERDAY)),
    });
    await measure();
    await write(first, "1");
    expect(screen.queryByTestId("notice")).toBeNull();

    api.routes["/daily/binairo"] = answers(puzzle(TODAY));
    await refreshDay(aDay(TODAY));
    const line = "Virou o dia! Este puzzle é de 24 de dezembro.";
    expect(screen.getByText(line)).toBeOnTheScreen();
    expect(said().at(-1)).toBe(line);
    expect(screen.getByText("63 de 64")).toBeOnTheScreen();

    const link = screen.getByRole("link", { name: "Abrir o de hoje" });
    expect(flat(link).minHeight).toBe(44);
    await fireEvent.press(link);
    await wait();
    await measure();
    expect(screen.queryByTestId("notice")).toBeNull();
    expect(screen.getByText("62 de 64")).toBeOnTheScreen();
  });

  it("T-MOB-S1180a takes a puzzle newer than the day it knows, with no line", async () => {
    await openBinairo({
      "/day": answers(aDay(YESTERDAY)),
    });
    await measure();
    expect(cell(first)).toBeOnTheScreen();
    expect(screen.queryByTestId("notice")).toBeNull();
  });
});

describe("the ending", () => {
  it.each([
    ["light", light],
    ["dark", dark],
  ] as const)(
    "T-MOB-S1181 shows time, hints, the day and the streak, once the win is recorded (%s)",
    async (theme, palette) => {
      const { api, said } = await openBinairo({}, { theme });
      await measure();
      await fireEvent.press(
        screen.getByLabelText(messages.play.hint.available(3)),
      );
      await wait(60_000);
      const left = [first, second].filter(
        (at) => !/: 1/.test(String(cell(at).props.accessibilityLabel)),
      );
      expect(left).toHaveLength(1);
      await write(left[0]!, "1");
      await wait(3_000);

      const words = "Binairo concluído em 01:00, com 1 dica";
      const stamp = within(screen.getByLabelText(words));
      expect(stamp.getByText("Concluído")).toBeOnTheScreen();
      expect(flat(stamp.getByText("01:00")).color).toBe(palette.ink);
      expect(stamp.getByText("com 1 dica")).toBeOnTheScreen();
      expect(said()).toContain(words);
      expect(screen.getByLabelText("25 de dezembro de 2026")).toHaveTextContent(
        "25 dez",
      );
      expect(api.to("/completions")).toHaveLength(1);

      const streak = within(screen.getByTestId("streak-card"));
      expect(screen.getByLabelText("sequência de 3 dias")).toBeOnTheScreen();
      expect(flat(streak.getByText("3"))).toMatchObject({
        fontFamily: "Fraunces-600-30",
        color: palette.accentApp,
      });
      expect(streak.getByText("— mantida por hoje.")).toBeOnTheScreen();
      expect(flat(screen.getAllByTestId("tape", hidden)[0]!)).toMatchObject({
        width: 58,
        backgroundColor: accentTint(palette, "binairo", 0.32),
      });
      await fireEvent.press(back());
      expect(router.dismissTo).toHaveBeenLastCalledWith("/");
    },
  );

  it("T-MOB-S1181a a lost game uses the site's words, on a stamp that drops", async () => {
    const lost = {
      date: TODAY,
      status: "lost",
      hydrated: true,
      now: 0,
      timer: { accumulatedMs: 9_000, runningSince: null },
    } as const;
    const LostMines = () => {
      const { DailyScreen } = jest.requireActual<
        typeof import("../src/daily/daily-screen")
      >("../src/daily/daily-screen");
      return (
        <DailyScreen
          game="minesweeper"
          claim={undefined}
          state={lost}
          loading={null}
          haptics={null}
          result={{ elapsedMs: 9_000, hintsUsed: 0 }}
        >
          {() => null}
        </DailyScreen>
      );
    };
    await openBinairo({}, { page: () => LostMines });
    const { label, detail, aria } =
      messages.games.minesweeper.conclusion.played;
    const stamp = within(screen.getByLabelText(aria));
    expect(stamp.getByText(label)).toBeOnTheScreen();
    expect(stamp.getByText(detail)).toBeOnTheScreen();
    expect(screen.queryByText("00:09", { exact: false })).toBeNull();
  });

  it("T-MOB-S1182 offline, says the result is kept here and shows no streak", async () => {
    const { api } = await openBinairo({ "/completions": noAnswer });
    await finish();
    expect(screen.getByText("Concluído")).toBeOnTheScreen();
    expect(
      screen.getByText(messages.conclusion.sync.pending),
    ).toBeOnTheScreen();
    expect(screen.queryByTestId("streak-card")).toBeNull();
    expect(screen.queryByTestId("conclusion-stats", hidden)).toBeNull();

    api.routes["/completions"] = record;
    await wait(10_000);
    expect(screen.queryByText(messages.conclusion.sync.pending)).toBeNull();
    expect(screen.getByTestId("streak-card")).toBeOnTheScreen();
  });

  it("T-MOB-S1182a a refused result says so and shows no streak", async () => {
    const logged = jest.spyOn(console, "error").mockImplementation(() => {});
    await openBinairo({ "/completions": () => reply(422, {}) });
    await finish();
    expect(
      screen.getByText(messages.conclusion.sync.rejected),
    ).toBeOnTheScreen();
    expect(screen.queryByTestId("streak-card")).toBeNull();
    logged.mockRestore();
  });

  it("T-MOB-S1183 a win glows, then its stamp presses", async () => {
    await openBinairo();
    await measure();
    await write(first, "1");
    await write(second, "1");
    expect(flat(cell(0)).animationName).toBeDefined();
    await wait(3_000);
    expect(screen.getByTestId("stamp-flourish-won", hidden)).toBeOnTheScreen();
  });

  it("T-MOB-S1183a a game reopened done is still: no glow, no press, no buzz, nothing read out", async () => {
    const { said } = await openBinairo(
      {},
      { before: (app) => void app.writePlayRecord(finished(TODAY)) },
    );
    expect(screen.queryByTestId("board-well")).toBeNull();
    expect(screen.queryByTestId("stamp-flourish-won", hidden)).toBeNull();
    expect(screen.getByText("Concluído")).toBeOnTheScreen();
    expect(
      screen.getByLabelText("Binairo concluído em 04:12, com 1 dica"),
    ).toBeOnTheScreen();
    expect(said().filter((text) => /concluído/.test(text))).toEqual([]);
    expect(felt).not.toHaveBeenCalled();
  });
});

describe("what was already played", () => {
  it("T-MOB-S1184 a restored game does not buzz, and the next moves do", async () => {
    const started: BinairoPlayRecord = {
      ...finished(TODAY),
      entries: solution.map((v, i) => (i === first ? v : null)),
      grid: undefined,
      concluded: false,
      syncOutcome: "pending",
    };
    await openBinairo(
      {},
      { before: (app) => void app.writePlayRecord(started) },
    );
    await measure();
    expect(screen.getByText("63 de 64")).toBeOnTheScreen();
    expect(felt).not.toHaveBeenCalled();
    await write(first, "erase");
    expect(felt.mock.calls).toEqual([["tick"]]);
    await write(first, "1");
    await write(second, "1");
    expect(felt.mock.calls).toEqual([["tick"], ["tick"], ["won"]]);
    await wait(3_000);
    expect(felt).toHaveBeenCalledTimes(3);
  });

  const { completedNote, completedBody, playedNote, playedBody } =
    messages.conclusion.remote;

  it.each([
    [
      { status: "completed", elapsedMs: 252_000, hintsUsed: 1 },
      "Binairo concluído em 04:12, com 1 dica",
      ["Concluído", "04:12", "com 1 dica"],
      "04:12",
      [completedNote, completedBody],
    ],
    [
      { status: "completed", elapsedMs: 252_000 },
      "Binairo concluído em 04:12",
      ["Concluído", "04:12"],
      "04:12",
      [completedNote, completedBody],
    ],
    [
      { status: "completed" },
      "Binairo concluído",
      ["Concluído"],
      "feito",
      [completedNote, completedBody],
    ],
    [
      { status: "played" },
      "Binairo concluído",
      ["Concluído"],
      "jogado",
      [playedNote, playedBody],
    ],
  ] as const)(
    "T-MOB-S1185 a game done elsewhere shows the server's result (%#)",
    async (claim, spoken, stamp, chip, [note, body]) => {
      const { said } = await openBinairo(
        { "/day": answers(aDay(TODAY, { binairo: claim })) },
        { theme: "dark" },
      );
      await wait();
      const face = screen.getByLabelText(spoken);
      expect(
        within(face)
          .getAllByText(/./)
          .map((t) => t.children[0]),
      ).toEqual(stamp);
      expect(flat(within(face).getByText("Concluído")).color).toBe(dark.ink);
      expect(screen.getByRole("header", { name: "Binairo" })).toBeOnTheScreen();
      expect(flat(screen.getByText(note)).color).toBe(dark.ink2);
      expect(flat(screen.getByText(body)).color).toBe(dark.ink2);
      expect(
        within(screen.getByTestId("chip-binairo")).getByText(chip),
      ).toBeOnTheScreen();
      expect(flat(screen.getAllByTestId("raised-face")[0]!)).toMatchObject({
        backgroundColor: dark.paperCard,
        borderColor: dark.line,
      });
      expect(screen.queryByTestId(/^stamp-flourish/, hidden)).toBeNull();
      expect(said().at(-1)).toBe(body);
      expect(screen.queryByTestId("board-well")).toBeNull();
      expect(
        screen.queryByRole("button", { name: messages.share.label }),
      ).toBeNull();
      await fireEvent.press(back());
      expect(router.dismissTo).toHaveBeenLastCalledWith("/");
    },
  );

  it("T-MOB-S1185a a game done elsewhere stays done when the day moves on", async () => {
    jest.setSystemTime(new Date("2026-12-24T15:00:00Z"));
    const { refreshDay } = await openBinairo({
      "/day": answers(aDay(YESTERDAY, { binairo: { status: "completed" } })),
      "/daily/binairo": answers(puzzle(YESTERDAY)),
    });
    await refreshDay(aDay(TODAY));
    expect(
      screen.getByText(messages.conclusion.remote.completedBody),
    ).toBeOnTheScreen();
    expect(screen.queryByTestId("board-well")).toBeNull();
  });

  it("T-MOB-S1185b a claim the server takes back that same day deals the board", async () => {
    const { refreshDay } = await openBinairo({
      "/day": answers(aDay(TODAY, { binairo: { status: "completed" } })),
    });
    await refreshDay(aDay(TODAY));
    await measure();
    expect(cell(first)).toBeOnTheScreen();
  });

  it("T-MOB-S1186 keeps each move, so a closed app opens where it was", async () => {
    const { reopen, close } = await openBinairo();
    await measure();
    await write(first, "1");
    await close();
    await reopen();
    await measure();
    expect(screen.getByText("63 de 64")).toBeOnTheScreen();
    expect(Storage.getLengthSync()).toBeGreaterThan(0);
  });
});
