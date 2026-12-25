import { GAMES } from "@miolos/core";
import { messages } from "@miolos/play/i18n";
import { userEvent } from "@testing-library/react-native";
import { renderRouter, screen } from "expo-router/testing-library";
import { Text } from "react-native";

import Layout from "../src/app/_layout";
import Home from "../src/app/index";
import FreePlayIndex from "../src/app/modo-livre/index";
import { flags } from "../src/dev/flags";

jest.unmock("expo-router");
jest.mock("../src/dev/flags", () => ({ flags: { devScreens: false } }));

jest.setTimeout(60_000);

const routes = {
  _layout: Layout,
  index: Home,
  "modo-livre/index": FreePlayIndex,
  "modo-livre/binairo": () => <Text>tabuleiro</Text>,
  "modo-livre/sudoku": () => <Text>grade</Text>,
  "modo-livre/cruzadinha": () => <Text>pistas</Text>,
  "modo-livre/nonogram": () => <Text>figura</Text>,
  "modo-livre/rainhas": () => <Text>coroas</Text>,
  "modo-livre/campo-minado": () => <Text>minas</Text>,
};

const NATIVE = [
  "Binairo",
  "Sudoku",
  "Nonogram",
  "Cruzadinha",
  "Rainhas",
  "Campo Minado",
];

describe("free play index", () => {
  beforeAll(() => {
    flags.devScreens = false;
  });

  it("T-MOB-S278 the hub's door opens the index", async () => {
    await renderRouter(routes);
    const door = screen.getByRole("link", {
      name: messages.hoje.links.freePlay,
    });
    expect(door).toHaveProp(
      "accessibilityHint",
      messages.hoje.links.freePlayLead,
    );
    await userEvent.press(door);
    expect(screen).toHavePathname("/modo-livre");
    expect(
      screen.getByRole("header", { name: messages.freePlay.title }),
    ).toBeOnTheScreen();
    expect(screen.getByText(messages.freePlay.lead)).toBeOnTheScreen();
  });

  it("T-MOB-S278a lists only the games with a native screen, in the site's order", async () => {
    await renderRouter(routes, { initialUrl: "/modo-livre" });
    const names = GAMES.map((game) => messages.games[game].name);
    expect(
      screen
        .getAllByText(new RegExp(`^(${names.join("|")})$`))
        .map((title) => title.props.children as string),
    ).toEqual(names.filter((name) => NATIVE.includes(name)));
    expect(
      screen.getByText(messages.games.binairo.description),
    ).toBeOnTheScreen();
  });

  it.each([
    [/Binairo/, "/modo-livre/binairo"],
    [/Sudoku/, "/modo-livre/sudoku"],
    [/Cruzadinha/, "/modo-livre/cruzadinha"],
    [/Nonogram/, "/modo-livre/nonogram"],
    [/Rainhas/, "/modo-livre/rainhas"],
    [/Campo Minado/, "/modo-livre/campo-minado"],
  ])("T-MOB-S690 the %s card opens %s", async (name, path) => {
    await renderRouter(routes, { initialUrl: "/modo-livre" });
    await userEvent.press(screen.getByRole("link", { name }));
    expect(screen).toHavePathname(path);
  });

  it("T-MOB-S278b goes back to the hub", async () => {
    await renderRouter(routes, { initialUrl: "/modo-livre" });
    await userEvent.press(
      screen.getByRole("link", { name: messages.play.backAria }),
    );
    expect(screen).toHavePathname("/");
  });
});
