import { KEY_GLYPHS, type KeyGlyphName } from "@miolos/ui/key-glyphs";

import styles from "./key-glyph.module.css";

export function KeyGlyph({ name }: { readonly name: KeyGlyphName }) {
  return (
    <svg
      className={styles.glyph}
      aria-hidden
      focusable="false"
      viewBox="0 0 24 24"
      width="1.25em"
      height="1.25em"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d={KEY_GLYPHS[name]} />
    </svg>
  );
}
