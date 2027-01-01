import { messages, routes } from "@miolos/play/i18n";
import {
  settingsGames,
  type SettingsGame,
} from "@miolos/play/settings/settings";
import { fireEvent, screen } from "@testing-library/react-native";
import { router } from "expo-router";
import Storage from "expo-sqlite/kv-store";

import { copy } from "../src/copy";
import { bearerOf, noAnswer, reply, TOKENS, type Route } from "./api";
import { answers, felt, open, wait } from "./open-screen";

jest.setTimeout(60_000);

const words = messages.settings;
const STATE = "/account/game-settings/state";
const TELEMETRY = "/account/telemetry";

const openAjustes = (routes: Record<string, Route> = {}) =>
  open({
    page: () =>
      jest.requireActual<typeof import("../src/settings/settings-screen")>(
        "../src/settings/settings-screen",
      ).SettingsScreen,
    routes: {
      [`${TELEMETRY}/state`]: answers({ sending: true }),
      [STATE]: answers({ settings: null }),
      ...routes,
    },
  });

const press = async (role: "radio" | "switch" | "tab", name: string) => {
  await fireEvent.press(screen.getByRole(role, { name }));
  await wait();
};
const toggle = (name: string) => screen.getByRole("switch", { name });
const tabName = (tab: "general" | SettingsGame) =>
  tab === "general" ? words.games.tabs.general : messages.games[tab].name;

beforeEach(() => {
  jest.useFakeTimers();
  jest.clearAllMocks();
  Storage.clearSync();
});

afterEach(() => {
  jest.useRealTimers();
});

describe("Ajustes", () => {
  it("T-MOB-S1500 draws the cards in order, with the deletion last", async () => {
    await openAjustes();

    expect(
      screen
        .getAllByRole("header")
        .map(({ props }) => props.children as unknown),
    ).toEqual([
      words.title,
      words.account.heading,
      words.theme.heading,
      copy.settings.haptics.heading,
      words.games.heading,
      words.telemetry.heading,
      messages.deleteAccount.heading,
    ]);
    expect(screen.getByText(words.lead)).toBeOnTheScreen();
    expect(
      screen.getByRole("button", { name: messages.deleteAccount.start }),
    ).toBeOnTheScreen();
  });

  it("T-MOB-S1501 keeps the chosen theme, and shows it again the next time", async () => {
    const { close, reopen } = await openAjustes();
    expect(
      screen.getByRole("radio", { name: words.theme.system }),
    ).toBeChecked();

    await press("radio", words.theme.dark);
    expect(screen.getByRole("radio", { name: words.theme.dark })).toBeChecked();
    await close();
    await reopen();

    expect(screen.getByRole("radio", { name: words.theme.dark })).toBeChecked();
    expect(Storage.getItemSync("miolos-theme")).toBe("dark");
  });

  it("T-MOB-S1502 turns vibration off and on, with one tick on the way on", async () => {
    await openAjustes();
    const name = copy.settings.haptics.label;
    expect(toggle(name)).toBeChecked();

    await press("switch", name);
    expect(toggle(name)).not.toBeChecked();
    expect(Storage.getItemSync("miolos-haptics")).toBe("off");
    expect(felt).not.toHaveBeenCalled();

    await press("switch", name);
    expect(toggle(name)).toBeChecked();
    expect(felt.mock.calls).toEqual([["tick"]]);
  });

  it("T-MOB-S1503 leaves the sync row out, keeping one left on so it can be turned off", async () => {
    const { label } = words.games.sync;
    const { api, close, reopen } = await openAjustes();
    expect(screen.queryByRole("switch", { name: label })).toBeNull();
    expect(api.to(STATE)).toEqual([]);

    Storage.setItemSync(
      "miolos-settings-sync",
      JSON.stringify({ on: true, pending: false }),
    );
    await close();
    await reopen();
    expect(toggle(label)).toBeChecked();

    await press("switch", label);
    expect(screen.queryByRole("switch", { name: label })).toBeNull();
    expect(Storage.getItemSync("miolos-settings-sync")).toBeNull();
  });

  it("T-MOB-S1504 shows one tab of rows at a time, and writes what a row says", async () => {
    await openAjustes();
    const { showClock, showErrors } = words.games.flags;

    expect(
      screen.getByRole("tab", { name: tabName("general") }),
    ).toBeSelected();
    expect(toggle(showClock.label)).toBeChecked();
    expect(screen.queryByRole("switch", { name: showErrors.label })).toBeNull();

    await press("tab", tabName("sudoku"));
    expect(screen.getByRole("tab", { name: tabName("sudoku") })).toBeSelected();
    expect(
      screen.getByRole("tab", { name: tabName("general") }),
    ).not.toBeSelected();
    expect(screen.queryByRole("switch", { name: showClock.label })).toBeNull();
    await press("switch", showErrors.label);

    expect(toggle(showErrors.label)).toBeChecked();
    expect(JSON.parse(Storage.getItemSync("miolos-settings")!)).toMatchObject({
      games: { sudoku: { showErrors: true } },
    });
  });

  it("T-MOB-S1505 names no mouse, key or browser in any row it can draw", async () => {
    await openAjustes();
    const banned = /mouse|botão (direito|esquerdo)|\btecla\b|navegador/i;
    const tabs = ["general", ...settingsGames()] as const;
    const hinted: string[] = [];

    for (const tab of tabs) {
      await press("tab", tabName(tab));
      expect(screen.queryAllByText(banned)).toHaveLength(0);
      for (const hint of Object.values(copy.settings.hints)) {
        hinted.push(...screen.queryAllByText(hint).map(() => hint));
      }
    }

    expect(hinted).toEqual([
      copy.settings.hints.firstValue,
      copy.settings.hints.questionMarks,
    ]);
  });

  it("T-MOB-S1506 gives the same words to a game's own sheet", async () => {
    await open({
      page: () => {
        const { SettingsSheet } = jest.requireActual<
          typeof import("../src/settings/settings-sheet")
        >("../src/settings/settings-sheet");
        return function Sheet() {
          return <SettingsSheet game="minesweeper" clock onClose={() => {}} />;
        };
      },
      routes: {},
    });

    expect(
      screen.getByText(copy.settings.hints.questionMarks),
    ).toBeOnTheScreen();
    expect(screen.queryByText(words.games.flags.questionMarks.hint)).toBeNull();
  });
});

describe("the measurements switch", () => {
  const name = words.telemetry.toggle;

  it("T-MOB-S1507 shows the account's choice and settles on the server's answer", async () => {
    const { api } = await openAjustes({
      [TELEMETRY]: answers({ sending: false }),
    });
    expect(toggle(name)).toBeChecked();

    await press("switch", name);

    expect(api.to(TELEMETRY).map(({ body }) => body)).toEqual([
      { sending: false },
    ]);
    expect(toggle(name)).not.toBeChecked();
    expect(screen.queryByText(words.telemetry.error)).toBeNull();
  });

  it("T-MOB-S1508 says a change failed, and shows what the server holds", async () => {
    const { said } = await openAjustes({
      [TELEMETRY]: () => reply(500, {}),
    });

    await press("switch", name);

    expect(toggle(name)).toBeChecked();
    expect(toggle(name)).toBeEnabled();
    expect(screen.getByText(words.telemetry.error)).toBeOnTheScreen();
    expect(said()).toContain(words.telemetry.error);
  });

  it("T-MOB-S1509 says it could not load, with no switch", async () => {
    await openAjustes({ [`${TELEMETRY}/state`]: noAnswer });

    expect(screen.getByText(words.telemetry.unavailable)).toBeOnTheScreen();
    expect(screen.queryByRole("switch", { name })).toBeNull();
  });

  it("T-MOB-S1511 shows the new account's choice after a deletion", async () => {
    const { api } = await openAjustes({
      [`${TELEMETRY}/state`]: (sent) =>
        reply(200, { sending: bearerOf(sent) !== TOKENS[0] }),
      "/account/delete": answers({ deleted: true }),
      "/day": noAnswer,
    });
    expect(toggle(name)).not.toBeChecked();

    const { start, confirm, done } = messages.deleteAccount;
    for (const label of [start, confirm]) {
      await fireEvent.press(screen.getByRole("button", { name: label }));
      await wait();
    }

    expect(screen.getByText(done)).toBeOnTheScreen();
    expect(api.to("/session/native")).toHaveLength(2);
    expect(toggle(name)).toBeChecked();
  });

  it("T-MOB-S1510 links to what is measured", async () => {
    await openAjustes();

    await fireEvent.press(
      screen.getByRole("link", { name: words.telemetry.privacyLink }),
    );

    expect(router.push).toHaveBeenCalledWith(routes.privacy);
  });
});
