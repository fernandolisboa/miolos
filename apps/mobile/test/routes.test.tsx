import {
  act,
  fireEvent,
  renderRouter,
  screen,
} from "expo-router/testing-library";
import Storage from "expo-sqlite/kv-store";
import { useColorScheme } from "react-native";

import { messages, todaySaoPauloDate } from "@miolos/play/i18n";
import { writePlayRecord } from "@miolos/play/play/play-record";
import { router } from "expo-router";

import config from "../app.config";
import NotFound from "../src/app/+not-found";
import Layout from "../src/app/_layout";
import Gallery from "../src/app/galeria";
import Home from "../src/app/index";
import Archive from "../src/app/arquivo/index";
import ArchiveDay from "../src/app/arquivo/[data]/index";
import Binairo from "../src/app/binairo";
import Crossword from "../src/app/cruzadinha";
import Sudoku from "../src/app/sudoku";
import Nonogram from "../src/app/nonogram";
import Queens from "../src/app/rainhas";
import Minesweeper from "../src/app/campo-minado";
import Termo from "../src/app/termo";
import DevScreens from "../src/app/telas";
import Update from "../src/app/atualizar";
import Engine from "../src/app/motor";
import Game from "../src/app/partida";
import NonogramGame from "../src/app/partida-nonogram";
import QueensGame from "../src/app/partida-rainhas";
import MinesweeperGame from "../src/app/partida-campo-minado";
import SudokuGame from "../src/app/partida-sudoku";
import CrosswordGame from "../src/app/partida-cruzadinha";
import TermoGame from "../src/app/partida-termo";
import { flags } from "../src/dev/flags";
import { aDay } from "./a-day";
import { API_URL, fakeApi, reply } from "./api";
import { finishedGame } from "./finished-game";
import { nativePlatform } from "../src/platform/native-platform";

jest.unmock("expo-router");
jest.mock("../src/dev/flags", () => ({ flags: { devScreens: false } }));

jest.setTimeout(60_000);

const routes = {
  _layout: Layout,
  index: Home,
  binairo: Binairo,
  cruzadinha: Crossword,
  sudoku: Sudoku,
  nonogram: Nonogram,
  rainhas: Queens,
  "campo-minado": Minesweeper,
  termo: Termo,
  telas: DevScreens,
  galeria: Gallery,
  motor: Engine,
  atualizar: Update,
  partida: Game,
  "partida-sudoku": SudokuGame,
  "partida-cruzadinha": CrosswordGame,
  "partida-nonogram": NonogramGame,
  "partida-rainhas": QueensGame,
  "partida-campo-minado": MinesweeperGame,
  "partida-termo": TermoGame,
  "arquivo/index": Archive,
  "arquivo/[data]/index": ArchiveDay,
  "+not-found": NotFound,
};

beforeEach(() => {
  process.env.EXPO_PUBLIC_API_URL = API_URL;
  fakeApi({
    "/day": () => reply(200, aDay(todaySaoPauloDate(new Date()))),
  });
});

describe("dev screens", () => {
  it("T-MOB-S15 are unreachable and unlinked without the flag", async () => {
    flags.devScreens = false;
    await renderRouter(routes, { initialUrl: "/atualizar" });
    expect(screen).not.toHavePathname("/atualizar");
    expect(screen.queryByText("Atualizar")).toBeNull();
    expect(screen.queryByText("Saiu Miolos novo")).toBeNull();
    await renderRouter(routes, { initialUrl: "/galeria" });
    expect(screen).not.toHavePathname("/galeria");
    expect(screen.queryByText("Galeria")).toBeNull();
    expect(screen.queryByTestId("gallery-button")).toBeNull();
  });

  it.each([
    "/telas",
    "/motor",
    "/partida",
    "/partida-sudoku",
    "/partida-cruzadinha",
    "/partida-nonogram",
    "/partida-rainhas",
    "/partida-campo-minado",
    "/partida-termo",
  ])("T-MOB-S285 keeps %s away without the flag", async (route) => {
    flags.devScreens = false;
    await renderRouter(routes, { initialUrl: route });
    expect(screen).not.toHavePathname(route);
    expect(screen.queryByText(/^Partida/)).toBeNull();
    expect(screen.queryByTestId(/^(cell|tile)-/)).toBeNull();
  });

  it("T-MOB-S21 sends an unknown link to the hub", async () => {
    await renderRouter(routes, { initialUrl: "/nada" });
    expect(screen).toHavePathname("/");
  });

  it("T-MOB-S21a leaves Expo's own sitemap screen out", () => {
    expect(config.plugins).toContainEqual(["expo-router", { sitemap: false }]);
  });

  it("T-MOB-S16 are one long press on the wordmark away, with the flag", async () => {
    flags.devScreens = true;
    await renderRouter(routes);
    expect(screen.queryByRole("button", { name: "Galeria" })).toBeNull();
    await fireEvent(screen.getByTestId("wordmark"), "longPress");
    expect(screen).toHavePathname("/telas");
    for (const name of [
      "Galeria",
      "Motor",
      "Atualizar",
      "Partida",
      "Partida de Sudoku",
      "Partida de Cruzadinha",
      "Partida de Nonogram",
      "Partida de Rainhas",
      "Partida de Campo Minado",
      "Partida de Termo",
    ]) {
      expect(screen.getByRole("button", { name })).toBeOnTheScreen();
    }
  });
});

describe("the daily", () => {
  it.each([
    ["Binairo", "/binairo"],
    ["Cruzadinha", "/cruzadinha"],
    ["Sudoku", "/sudoku"],
    ["Nonogram", "/nonogram"],
    ["Rainhas", "/rainhas"],
    ["Campo Minado", "/campo-minado"],
    ["Termo", "/termo"],
  ])(
    "T-MOB-S1186a %s opens from its card and comes back to Hoje",
    async (name, path) => {
      await renderRouter(routes);
      await fireEvent.press(
        await screen.findByRole("link", { name: `Jogar ${name}` }),
      );
      expect(screen).toHavePathname(path);
      await fireEvent.press(await screen.findByText(messages.play.back));
      expect(screen).toHavePathname("/");
    },
  );

  it("T-MOB-S1186b moves a game done behind it to Feitos hoje, for real", async () => {
    const today = todaySaoPauloDate(new Date());
    await renderRouter(routes);
    await screen.findByRole("link", { name: "Jogar Binairo" });
    await act(() => {
      router.push("/binairo");
    });
    await act(() => {
      writePlayRecord({ ...finishedGame, date: today, pendingSync: false });
      router.back();
    });
    expect(screen).toHavePathname("/");
    expect(screen.getByTestId("done-binairo")).toBeOnTheScreen();
    expect(screen.queryByTestId("card-binairo")).toBeNull();
  });
});

describe("leaving a screen", () => {
  it("T-MOB-S24a swipes back from the edge alone, so a stray swipe keeps the game", async () => {
    await renderRouter(routes);
    const [top] = screen.container.queryAll(
      (view) => "statusBarStyle" in view.props,
    );
    expect(top?.props.fullScreenSwipeEnabled).toBe("false");
  });
});

describe("start", () => {
  it("T-MOB-S265d has the settings in memory before the first render", () => {
    const read = jest.spyOn(Storage, "getItemSync");
    nativePlatform.storage.open()?.getItem("miolos-settings");
    expect(read).not.toHaveBeenCalled();
    read.mockRestore();
  });
});

describe("status bar", () => {
  it.each([
    ["light", "dark"],
    ["dark", "light"],
  ] as const)(
    "T-MOB-S24 on the %s theme draws %s icons",
    async (scheme, icons) => {
      jest.mocked(useColorScheme).mockReturnValue(scheme);
      await renderRouter(routes);
      const [top] = screen.container.queryAll(
        (view) => "statusBarStyle" in view.props,
      );
      expect(top?.props.statusBarStyle).toBe(icons);
    },
  );
});

describe("the archive", () => {
  it("T-MOB-S1394 comes back from a day to the month it left, and then to Hoje", async () => {
    fakeApi({
      "/day": () => reply(200, aDay(todaySaoPauloDate(new Date()))),
      "/archive": () => reply(200, { dates: ["2026-12-24", "2026-11-15"] }),
      "/archive/day?date=2026-11-15": () => reply(404, {}),
    });
    await renderRouter(routes);
    await fireEvent.press(
      await screen.findByRole("link", { name: messages.hoje.links.archive }),
    );
    await fireEvent.press(
      await screen.findByRole("button", { name: /^Mês anterior/ }),
    );
    await fireEvent.press(screen.getByTestId("day-2026-11-15"));
    expect(screen).toHavePathname("/arquivo/2026-11-15");
    await fireEvent.press(
      await screen.findByRole("link", {
        name: "Voltar para novembro de 2026",
      }),
    );
    expect(screen).toHavePathname("/arquivo");
    expect(screen.getByTestId("calendar-title")).toHaveTextContent(
      "novembro de 2026",
    );
    await fireEvent.press(
      screen.getByRole("link", { name: messages.play.backAria }),
    );
    expect(screen).toHavePathname("/");
  });
});
