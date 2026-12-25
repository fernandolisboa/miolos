import { MINE_GLYPHS } from "@miolos/ui/mine-glyphs";

import styles from "./minefield.module.css";

export function FlagGlyph({ crossed = false }: { readonly crossed?: boolean }) {
  return (
    <svg aria-hidden viewBox="0 0 24 24" className={styles.glyph}>
      <path d={MINE_GLYPHS.pole} stroke="currentColor" strokeWidth="2" />
      <path d={MINE_GLYPHS.cloth} fill="var(--accent-app)" />
      {crossed && (
        <path
          d={MINE_GLYPHS.cross}
          stroke="var(--accent-app)"
          strokeWidth="2.5"
        />
      )}
    </svg>
  );
}

export function MineGlyph() {
  return (
    <svg aria-hidden viewBox="0 0 24 24" className={styles.glyph}>
      <path d={MINE_GLYPHS.spikes} stroke="currentColor" strokeWidth="2" />
      <circle cx="12" cy="12" r="6" fill="currentColor" />
    </svg>
  );
}
