import type { Game } from "@miolos/core";
import { pastDayCopy } from "@miolos/play/day/past-day-copy";
import { usePastDay } from "@miolos/play/day/use-past-day";
import { playRoutes } from "@miolos/play/i18n";
import type { ReactNode } from "react";

import styles from "./past-day.module.css";

export function PastDay({
  game,
  date,
  children,
}: {
  readonly game: Game;
  readonly date: string;
  readonly children: ReactNode;
}) {
  const past = usePastDay(date);

  return (
    <div className={past ? styles.past : styles.today}>
      <div aria-live="polite">
        {past && (
          <div className={styles.notice}>
            <p className={styles.line}>{pastDayCopy.pastDay(date)}</p>
            <a className={styles.link} href={playRoutes[game]}>
              {pastDayCopy.openToday}
            </a>
          </div>
        )}
      </div>
      {children}
    </div>
  );
}
