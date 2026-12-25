import { renderRouter, screen } from "expo-router/testing-library";
import Storage from "expo-sqlite/kv-store";
import { useColorScheme } from "react-native";

import config from "../app.config";
import NotFound from "../src/app/+not-found";
import Layout from "../src/app/_layout";
import Gallery from "../src/app/galeria";
import Home from "../src/app/index";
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
import { nativePlatform } from "../src/platform/native-platform";

jest.unmock("expo-router");
jest.mock("../src/dev/flags", () => ({ flags: { devScreens: false } }));

jest.setTimeout(60_000);

const routes = {
  _layout: Layout,
  index: Home,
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
  "+not-found": NotFound,
};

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

  it("T-MOB-S16 are linked from the hub with the flag", async () => {
    flags.devScreens = true;
    await renderRouter(routes);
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
