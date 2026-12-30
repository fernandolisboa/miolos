import type { Game } from "@miolos/core";
import { monthOf } from "@miolos/play/archive/calendar";
import {
  archiveGameRoute,
  archiveMonthRoute,
  formatLongDate,
  formatMonth,
  formatTitleDate,
  messages,
} from "@miolos/play/i18n";
import { DAY_GAMES } from "@miolos/play/play/day-games";

import { PageTopBar } from "../../src/components/page-top-bar";
import { ArchiveDayCard } from "./day-card";
import styles from "./arquivo.module.css";

export function ArchiveDayView({
  date,
  games,
}: {
  readonly date: string;
  readonly games: readonly Game[];
}) {
  const copy = messages.archive;
  const longDate = formatLongDate(date);
  const month = monthOf(date);

  return (
    <main className={styles.page} data-page="arquivo-dia">
      <PageTopBar
        back={{
          href: archiveMonthRoute(month),
          label: copy.backToMonth(formatMonth(`${month}-01`)),
          ariaLabel: copy.backToMonthAria(formatMonth(`${month}-01`)),
        }}
      />

      <div className={styles.titleBlock}>
        <p className={styles.titleKicker}>{copy.title}</p>
        <h1 className={styles.title}>{formatTitleDate(date)}</h1>
      </div>

      <ul className={styles.cards}>
        {DAY_GAMES.filter((game) => games.includes(game)).map((game, index) => (
          <li key={game}>
            <ArchiveDayCard
              game={game}
              date={date}
              index={index}
              name={messages.games[game].name}
              kicker={messages.games[game].kicker}
              href={archiveGameRoute(date, game)}
              cardAria={copy.day.cardAria(messages.games[game].name, longDate)}
              cardAriaDone={copy.day.cardAriaDone(
                messages.games[game].name,
                longDate,
              )}
              cardAriaPlayed={copy.day.cardAriaPlayed(
                messages.games[game].name,
                longDate,
              )}
              done={copy.day.done}
              played={copy.day.played}
            />
          </li>
        ))}
      </ul>
    </main>
  );
}
