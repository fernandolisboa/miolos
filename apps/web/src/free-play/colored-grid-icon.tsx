import {
  TONE_GRID,
  TONE_GRID_SIDE,
} from "@miolos/play/free-play/tone-grid-icon";

import styles from "./free-play.module.css";

export function ColoredGridIcon() {
  return (
    <svg
      aria-hidden
      viewBox={`0 0 ${TONE_GRID_SIDE} ${TONE_GRID_SIDE}`}
      className={styles.toggleIcon}
    >
      {TONE_GRID.map(({ tone, ...square }, at) => (
        <rect key={at} data-tone={tone} {...square} />
      ))}
    </svg>
  );
}
