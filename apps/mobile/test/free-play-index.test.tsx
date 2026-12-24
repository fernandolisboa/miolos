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
};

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

  it("T-MOB-S278a lists only the games with a native screen", async () => {
    await renderRouter(routes, { initialUrl: "/modo-livre" });
    expect(
      screen.getByText(messages.games.binairo.description),
    ).toBeOnTheScreen();
    expect(screen.queryByText(messages.games.sudoku.name)).toBeNull();
    await userEvent.press(screen.getByRole("link", { name: /Binairo/ }));
    expect(screen).toHavePathname("/modo-livre/binairo");
  });

  it("T-MOB-S278b goes back to the hub", async () => {
    await renderRouter(routes, { initialUrl: "/modo-livre" });
    await userEvent.press(
      screen.getByRole("link", { name: messages.play.backAria }),
    );
    expect(screen).toHavePathname("/");
  });
});
