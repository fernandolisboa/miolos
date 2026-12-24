import { messages } from "@miolos/play/i18n";

import { GameTabs } from "./game-tabs";
import styles from "./page.module.css";
import { SyncToggle } from "./sync-toggle";

export function GamesSection() {
  const copy = messages.settings.games;
  return (
    <section className={styles.card} aria-labelledby="settings-games-heading">
      <h2 id="settings-games-heading" className={styles.heading}>
        {copy.heading}
      </h2>
      <p className={styles.body}>{copy.lead}</p>
      <div className={styles.sync}>
        <SyncToggle />
      </div>
      <GameTabs />
    </section>
  );
}
