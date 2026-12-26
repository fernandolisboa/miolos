import { messages, routes } from "@miolos/play/i18n";
import { fireEvent, screen } from "@testing-library/react-native";
import { router } from "expo-router";

import { aDay, NOON_TODAY, TODAY } from "./a-day";
import { answers, hidden, open } from "./open-screen";

jest.setTimeout(60_000);

const { menu, footer } = messages.hoje;

const openHoje = () =>
  open({
    page: () =>
      jest.requireActual<typeof import("../src/hub/hoje")>("../src/hub/hoje")
        .Hoje,
    routes: { "/day": answers(aDay(TODAY)) },
  });

const button = () => screen.getByRole("button", { name: menu.label });
const link = (name: string) => screen.queryByRole("link", { name });
const press = () => fireEvent.press(button());

beforeEach(() => {
  jest.useFakeTimers({ now: NOON_TODAY });
  jest.clearAllMocks();
});

afterEach(() => {
  jest.useRealTimers();
});

describe("the menu on Hoje", () => {
  it("T-MOB-S1512 opens and closes by its button, with the two pages in it", async () => {
    await openHoje();
    expect(button()).toBeCollapsed();
    expect(link(menu.stats)).toBeNull();

    await press();

    expect(button()).toBeExpanded();
    expect(link(menu.stats)).toBeOnTheScreen();
    expect(link(menu.settings)).toBeOnTheScreen();
  });

  it.each([
    [menu.stats, routes.stats],
    [menu.settings, routes.settings],
  ])("T-MOB-S1513 closes on %s and goes there", async (name, href) => {
    await openHoje();
    await press();

    await fireEvent.press(link(name)!);

    expect(router.push).toHaveBeenCalledWith(href);
    expect(link(name)).toBeNull();
    expect(button()).toBeCollapsed();
  });

  it.each([
    [
      "a tap outside",
      () => fireEvent.press(screen.getByTestId("hub-menu-backdrop", hidden)),
    ],
    [
      "Android's back button",
      () => fireEvent(screen.getByTestId("hub-menu-modal"), "requestClose"),
    ],
  ])("T-MOB-S1514 closes on %s and goes nowhere", async (_name, close) => {
    await openHoje();
    await press();

    await close();

    expect(link(menu.stats)).toBeNull();
    expect(button()).toBeCollapsed();
    expect(router.push).not.toHaveBeenCalled();
  });
});

describe("the foot of Hoje", () => {
  it("T-MOB-S1515 links to the two legal pages and names the company", async () => {
    await openHoje();
    expect(screen.getByText(footer.company)).toBeOnTheScreen();

    await fireEvent.press(link(footer.privacy)!);
    await fireEvent.press(link(footer.terms)!);

    expect(jest.mocked(router.push).mock.calls).toEqual([
      [routes.privacy],
      [routes.terms],
    ]);
  });
});
