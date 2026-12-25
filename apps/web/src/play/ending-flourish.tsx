"use client";

import { DUST, FLICKS } from "@miolos/play/play/flicks";
import { useSettings } from "@miolos/play/settings/settings";
import { useContext, type CSSProperties, type ReactNode } from "react";

import styles from "./ending-flourish.module.css";
import { JustEnded } from "./just-ended";

const FLICK_STYLES = FLICKS.map(
  ({ degrees, left, top }) =>
    ({
      left: `${String(left)}%`,
      top: `${String(top)}%`,
      "--angle": `${String(degrees)}deg`,
    }) satisfies CSSProperties,
);

const DUST_STYLES = DUST.map(
  (degrees) => ({ "--angle": `${String(degrees)}deg` }) satisfies CSSProperties,
);

export function EndingFlourish({
  outcome,
  children,
}: {
  readonly outcome: "won" | "lost";
  readonly children: ReactNode;
}) {
  const justEnded = useContext(JustEnded);
  const { endAnimation } = useSettings();
  const on = justEnded && endAnimation;
  const won = outcome === "won";
  const motion = won ? styles.press : styles.drop;
  return (
    <div className={on ? `${styles.anchor} ${motion}` : styles.anchor}>
      {children}
      {on ? (
        <div aria-hidden className={styles.flourish} data-ending={outcome}>
          {won ? (
            <>
              <span className={styles.ring} />
              {FLICK_STYLES.map((style, index) => (
                <span key={index} className={styles.flick} style={style} />
              ))}
            </>
          ) : (
            DUST_STYLES.map((style, index) => (
              <span key={index} className={styles.dust} style={style} />
            ))
          )}
        </div>
      ) : null}
    </div>
  );
}
