import { freePlayDescription } from "@miolos/play/free-play/description";
import { freePlayRoutes, messages, routes } from "@miolos/play/i18n";
import { DAY_GAMES } from "@miolos/play/play/day-games";
import type { Metadata } from "next";
import Link from "next/link";

import { accentVars } from "../../src/play/accent";
import { PageTopBar } from "../../src/components/page-top-bar";
import { OfflineNote } from "../../src/free-play/offline-note";
import { GameThumbnail } from "../../src/hub/game-thumbnail";
import { wordmarkTitle } from "../../src/metadata/wordmark-title";
import styles from "./page.module.css";

export const metadata: Metadata = {
  title: wordmarkTitle(messages.freePlay.title),
  description: messages.freePlay.lead,
  alternates: { canonical: routes.freePlay },
};

export default function FreePlayIndexPage() {
  return (
    <main className={styles.page} data-free-play="index">
      <PageTopBar />

      <div className={styles.titleBlock}>
        <h1 className={styles.title}>{messages.freePlay.title}</h1>
        <p className={styles.lead}>{messages.freePlay.lead}</p>
        <OfflineNote />
      </div>

      <section
        className={styles.games}
        style={{ "--card-count": DAY_GAMES.length }}
      >
        {DAY_GAMES.map((game) => (
          <Link
            key={game}
            className={styles.card}
            href={freePlayRoutes[game]}
            style={accentVars(game)}
          >
            <span aria-hidden className={styles.tape} />
            <span className={styles.thumb}>
              <GameThumbnail game={game} />
            </span>
            <span className={styles.cardBody}>
              <span className={styles.kicker}>
                {messages.games[game].kicker}
              </span>
              <span className={styles.cardTitle}>
                {messages.games[game].name}
              </span>
              <span className={styles.cardDescription}>
                {freePlayDescription(game)}
              </span>
            </span>
          </Link>
        ))}
      </section>
    </main>
  );
}
