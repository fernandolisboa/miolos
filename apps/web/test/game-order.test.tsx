import { render } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { GAMES, type Game } from "@miolos/core";
import { archiveGameRoute, freePlayRoutes, messages } from "@miolos/play/i18n";
import { DAY_GAMES } from "@miolos/play/play/day-games";
import { settingsGames } from "@miolos/play/settings/settings";

import { ArchiveDayView } from "../app/arquivo/day-view";
import FreePlayIndexPage from "../app/modo-livre/page";
import HojePage from "../app/page";

const DATE = "2026-08-01";

const hrefs = (container: HTMLElement, routeOf: (game: Game) => string) => {
  const routes = DAY_GAMES.map(routeOf);
  return [...container.querySelectorAll("a[href]")]
    .map((anchor) => anchor.getAttribute("href") ?? "")
    .filter((href) => routes.includes(href));
};

describe("one order for every list of games (T-WEB-S2523)", () => {
  it("deals Hoje, Modo livre, the archive day and Ajustes' tabs alike", () => {
    const names: readonly string[] = DAY_GAMES.map(
      (game) => messages.games[game].name,
    );

    const hoje = render(<HojePage />);
    expect(
      [...hoje.container.querySelectorAll("h2")]
        .map((title) => title.textContent)
        .filter((title) => names.includes(title ?? "")),
    ).toEqual(names);
    hoje.unmount();

    const freePlay = render(<FreePlayIndexPage />);
    expect(hrefs(freePlay.container, (game) => freePlayRoutes[game])).toEqual(
      DAY_GAMES.map((game) => freePlayRoutes[game]),
    );
    freePlay.unmount();

    const day = render(<ArchiveDayView date={DATE} games={GAMES} />);
    expect(
      hrefs(day.container, (game) => archiveGameRoute(DATE, game)),
    ).toEqual(DAY_GAMES.map((game) => archiveGameRoute(DATE, game)));

    expect(settingsGames()).toEqual(
      DAY_GAMES.filter((game) =>
        (settingsGames() as readonly Game[]).includes(game),
      ),
    );
  });

  it("T-WEB-S2524 draws each game's thumbnail in Modo livre", () => {
    const { container } = render(<FreePlayIndexPage />);
    const cards = [...container.querySelectorAll("section a")];

    expect(cards).toHaveLength(DAY_GAMES.length);
    for (const card of cards) {
      expect(
        card.querySelector("svg")?.closest("[aria-hidden]"),
      ).not.toBeNull();
    }
  });
});
