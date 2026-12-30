import { GAMES, recordFor } from "@miolos/core";
import { messages } from "@miolos/play/i18n";
import { DAY_GAMES } from "@miolos/play/play/day-games";
import { screen } from "@testing-library/react-native";
import { useLocalSearchParams } from "expo-router";
import type { ComponentType } from "react";

import { aDay, NOON_TODAY, TODAY, YESTERDAY } from "./a-day";
import { answers, hidden, open } from "./open-screen";

jest.mock("expo-router", () => ({
  router: { dismissTo: jest.fn(), push: jest.fn() },
  useIsFocused: jest.fn(() => true),
  useLocalSearchParams: jest.fn(() => ({})),
}));

jest.setTimeout(60_000);

const page = (path: string) => () =>
  jest.requireActual<{ default: ComponentType }>(path).default;
const idsFrom = (prefix: string) =>
  screen
    .queryAllByTestId(new RegExp(`^${prefix}-`), hidden)
    .map(({ props }) => (props.testID as string).slice(prefix.length + 1))
    .filter((id) => (GAMES as readonly string[]).includes(id));

beforeEach(() => {
  jest.useFakeTimers({ now: NOON_TODAY });
});

afterEach(() => {
  jest.useRealTimers();
});

describe("one order for every list of games", () => {
  it("T-MOB-S1680 deals Hoje alike", async () => {
    await open({
      page: () =>
        jest.requireActual<typeof import("../src/hub/hoje")>("../src/hub/hoje")
          .Hoje,
      routes: { "/day": answers(aDay(TODAY)) },
    });
    expect(idsFrom("card")).toEqual(DAY_GAMES);
  });

  it("T-MOB-S1680a deals Modo livre alike, each card with its thumbnail", async () => {
    await open({ page: page("../src/app/modo-livre/index"), routes: {} });
    const names: readonly string[] = DAY_GAMES.map(
      (game) => messages.games[game].name,
    );
    expect(
      screen
        .getAllByText(new RegExp(`^(${names.join("|")})$`))
        .map(({ props }) => props.children as string),
    ).toEqual(names);
    expect(screen.getAllByTestId("thumbnail", hidden)).toHaveLength(
      DAY_GAMES.length,
    );
  });

  it("T-MOB-S1680b deals an archived day alike", async () => {
    jest.mocked(useLocalSearchParams).mockReturnValue({ data: YESTERDAY });
    await open({
      page: page("../src/app/arquivo/[data]/index"),
      routes: {
        [`/archive/day?date=${YESTERDAY}`]: answers({
          date: YESTERDAY,
          games: recordFor(GAMES, () => true),
        }),
      },
    });
    expect(idsFrom("archive-card")).toEqual(DAY_GAMES);
  });
});
