import {
  MEDAL_STAR,
  medalGameSquare,
  medalStripes,
  type MedalArt,
  type MedalMark,
  type MedalTone,
} from "@miolos/play/medals/art";

import { ACCENTS } from "../play/accent";
import styles from "./medals-section.module.css";

export const TONE_COLORS: Readonly<Record<MedalTone, string>> = {
  app: "var(--accent-app)",
  paper: "var(--paper-card)",
  ink: "var(--ink)",
  ...ACCENTS,
};

function Mark({ mark }: { readonly mark: MedalMark }) {
  switch (mark.kind) {
    case "numeral":
      return (
        <text
          x="32"
          y="56"
          textAnchor="middle"
          dominantBaseline="central"
          className={styles.numeral}
          fontSize={mark.text.length >= 3 ? 14 : 19}
        >
          {mark.text}
        </text>
      );
    case "games":
      return mark.colors.map((tone, index) => (
        <rect
          key={tone}
          {...medalGameSquare(index)}
          width="7"
          height="7"
          rx="1.5"
          style={{ fill: TONE_COLORS[tone] }}
        />
      ));
    case "star":
      return <polygon points={MEDAL_STAR} className={styles.star} />;
  }
}

function Stripes({
  tones,
  side,
}: {
  readonly tones: readonly MedalTone[];
  readonly side: -1 | 1;
}) {
  return medalStripes(tones, side).map(({ tone, width, x1, x2 }, index) => (
    <line
      key={index}
      x1={x1}
      y1="0"
      x2={x2}
      y2="42"
      style={{ stroke: TONE_COLORS[tone], strokeWidth: width }}
    />
  ));
}

export function MedalPicture({ art }: { readonly art: MedalArt }) {
  return (
    <svg
      aria-hidden
      viewBox="0 0 64 84"
      className={styles.picture}
      style={{ "--ribbon": TONE_COLORS[art.ribbon] }}
    >
      <polygon points="10,0 26,0 40,40 26,44" className={styles.ribbonBack} />
      <Stripes tones={art.stripes} side={1} />
      <polygon points="54,0 38,0 24,40 38,44" className={styles.ribbon} />
      <Stripes tones={art.stripes} side={-1} />
      <circle cx="35" cy="59" r="22" className={styles.discShadow} />
      <circle cx="32" cy="56" r="22" className={styles.disc} />
      <circle cx="32" cy="56" r="16.5" className={styles.discLine} />
      <Mark mark={art.mark} />
    </svg>
  );
}
